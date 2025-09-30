from rest_framework import status, generics, permissions
from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response
from rest_framework.parsers import MultiPartParser, FormParser
from rest_framework.views import APIView
from django.shortcuts import get_object_or_404
from django.db.models import Q, Count, Sum, Avg
from django.utils import timezone
from datetime import timedelta
import json
from .models import (
    Expense, ExpenseCategory, ExpenseAnalytics, 
    AuditLog, Receipt, ExpenseApproval
)
from .serializers import (
    ExpenseSerializer, ExpenseStatusUpdateSerializer,
    ExpenseCategorySerializer, AnalyticsSerializer
)
from .ai_services_simple import (
    categorization_service, fraud_detection_service, ocr_service
)

def log_audit_event(user, expense, action, details=None, request=None):
    """Helper function to log audit events"""
    audit_data = {
        'user': user,
        'expense': expense,
        'action': action,
        'details': details or {}
    }
    
    if request:
        audit_data['ip_address'] = request.META.get('REMOTE_ADDR')
        audit_data['user_agent'] = request.META.get('HTTP_USER_AGENT', '')
    
    AuditLog.objects.create(**audit_data)

class ExpenseListCreateView(generics.ListCreateAPIView):
    serializer_class = ExpenseSerializer
    permission_classes = [permissions.IsAuthenticated]
    parser_classes = [MultiPartParser, FormParser]
    
    def get_queryset(self):
        queryset = Expense.objects.filter(owner=self.request.user)
        
        # Add filtering capabilities
        status_filter = self.request.query_params.get('status')
        if status_filter:
            queryset = queryset.filter(status=status_filter)
        
        category_filter = self.request.query_params.get('category')
        if category_filter:
            queryset = queryset.filter(category__name=category_filter)
        
        # Date range filtering
        date_from = self.request.query_params.get('date_from')
        date_to = self.request.query_params.get('date_to')
        if date_from:
            queryset = queryset.filter(created_at__gte=date_from)
        if date_to:
            queryset = queryset.filter(created_at__lte=date_to)
        
        return queryset.select_related('category').prefetch_related('receipts', 'approvals')
    
    def perform_create(self, serializer):
        expense = serializer.save(owner=self.request.user)
        
        # AI-powered categorization
        category_name, confidence = categorization_service.categorize_expense(
            expense.vendor, expense.description
        )
        
        if category_name:
            try:
                category = ExpenseCategory.objects.get(name=category_name)
                expense.category = category
                expense.ai_confidence = confidence
            except ExpenseCategory.DoesNotExist:
                pass
        
        # AI-powered fraud detection
        fraud_analysis = fraud_detection_service.analyze_expense(expense)
        expense.fraud_score = fraud_analysis['fraud_score']
        
        # Auto-flag high-risk expenses
        if fraud_analysis['fraud_score'] > 0.7:
            expense.status = 'FLAGGED'
        
        expense.save()
        
        # Log audit event
        log_audit_event(
            self.request.user, 
            expense, 
            'CREATE',
            {
                'ai_category': category_name,
                'ai_confidence': confidence,
                'fraud_score': fraud_analysis['fraud_score'],
                'fraud_indicators': fraud_analysis['indicators']
            },
            self.request
        )

class EnhancedExpenseDetailView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = ExpenseSerializer
    permission_classes = [permissions.IsAuthenticated]
    
    def get_queryset(self):
        return Expense.objects.filter(owner=self.request.user)
    
    def perform_update(self, serializer):
        expense = serializer.save()
        log_audit_event(self.request.user, expense, 'UPDATE', request=self.request)

class ManagerPendingExpensesView(generics.ListAPIView):
    serializer_class = ExpenseSerializer
    permission_classes = [permissions.IsAuthenticated]
    
    def get_queryset(self):
        # Only managers can access this view
        if self.request.user.role != 'MANAGER':
            return Expense.objects.none()
        
        queryset = Expense.objects.filter(
            Q(status='PENDING') | Q(status='FLAGGED') | Q(status='UNDER_REVIEW')
        )
        
        # Add priority filtering
        priority = self.request.query_params.get('priority')
        if priority:
            queryset = queryset.filter(priority=priority)
        
        # Add fraud score filtering
        high_risk = self.request.query_params.get('high_risk')
        if high_risk == 'true':
            queryset = queryset.filter(fraud_score__gte=0.7)
        
        return queryset.select_related('owner', 'category').prefetch_related('receipts')

class FraudDetectionView(APIView):
    permission_classes = [permissions.IsAuthenticated]
    
    def get(self, request):
        """Get fraud detection dashboard data"""
        if request.user.role != 'MANAGER':
            return Response({'error': 'Access denied'}, status=403)
        
        # High-risk expenses
        high_risk_expenses = Expense.objects.filter(fraud_score__gte=0.7)
        
        # Fraud statistics
        fraud_stats = {
            'total_flagged': high_risk_expenses.count(),
            'pending_review': high_risk_expenses.filter(status='FLAGGED').count(),
            'avg_fraud_score': Expense.objects.aggregate(
                avg_score=Avg('fraud_score')
            )['avg_score'] or 0,
            'top_risk_users': list(
                Expense.objects.filter(fraud_score__gte=0.5)
                .values('owner__username')
                .annotate(risk_count=Count('id'))
                .order_by('-risk_count')[:5]
            )
        }
        
        return Response({
            'fraud_stats': fraud_stats,
            'high_risk_expenses': ExpenseSerializer(high_risk_expenses[:10], many=True).data
        })

class AnalyticsDashboardView(APIView):
    permission_classes = [permissions.IsAuthenticated]
    
    def get(self, request):
        """Get analytics dashboard data"""
        user = request.user
        
        # Date range for analytics
        end_date = timezone.now()
        start_date = end_date - timedelta(days=30)
        
        if user.role == 'MANAGER':
            # Manager analytics - all expenses
            expenses = Expense.objects.filter(created_at__gte=start_date)
        else:
            # Employee analytics - own expenses
            expenses = Expense.objects.filter(
                owner=user, 
                created_at__gte=start_date
            )
        
        # Basic statistics
        stats = expenses.aggregate(
            total_amount=Sum('amount'),
            count=Count('id'),
            avg_amount=Avg('amount')
        )
        
        # Status breakdown
        status_breakdown = list(
            expenses.values('status')
            .annotate(count=Count('id'), total=Sum('amount'))
            .order_by('status')
        )
        
        # Category breakdown
        category_breakdown = list(
            expenses.filter(category__isnull=False)
            .values('category__name')
            .annotate(count=Count('id'), total=Sum('amount'))
            .order_by('-total')[:10]
        )
        
        # Monthly trends
        monthly_trends = []
        for i in range(6):
            month_start = end_date - timedelta(days=30*(i+1))
            month_end = end_date - timedelta(days=30*i)
            
            month_data = expenses.filter(
                created_at__gte=month_start,
                created_at__lt=month_end
            ).aggregate(
                total=Sum('amount'),
                count=Count('id')
            )
            
            monthly_trends.append({
                'month': month_start.strftime('%Y-%m'),
                'total': float(month_data['total'] or 0),
                'count': month_data['count']
            })
        
        return Response({
            'stats': {
                'total_amount': float(stats['total_amount'] or 0),
                'count': stats['count'],
                'avg_amount': float(stats['avg_amount'] or 0)
            },
            'status_breakdown': status_breakdown,
            'category_breakdown': category_breakdown,
            'monthly_trends': list(reversed(monthly_trends))
        })

class OCRProcessingView(APIView):
    permission_classes = [permissions.IsAuthenticated]
    parser_classes = [MultiPartParser, FormParser]
    
    def post(self, request):
        """Process receipt image with OCR"""
        if 'image' not in request.FILES:
            return Response({'error': 'No image provided'}, status=400)
        
        image_file = request.FILES['image']
        
        # Save temporary file for OCR processing
        import tempfile
        import os
        
        with tempfile.NamedTemporaryFile(delete=False, suffix='.jpg') as tmp_file:
            for chunk in image_file.chunks():
                tmp_file.write(chunk)
            tmp_file_path = tmp_file.name
        
        try:
            # Process with OCR
            ocr_result = ocr_service.extract_receipt_data(tmp_file_path)
            
            # Clean up temporary file
            os.unlink(tmp_file_path)
            
            return Response({
                'ocr_data': ocr_result,
                'suggestions': {
                    'vendor': ocr_result.get('vendor', ''),
                    'amount': ocr_result.get('amount', ''),
                    'date': ocr_result.get('date', '')
                }
            })
            
        except Exception as e:
            # Clean up temporary file on error
            if os.path.exists(tmp_file_path):
                os.unlink(tmp_file_path)
            
            return Response({
                'error': f'OCR processing failed: {str(e)}'
            }, status=500)

@api_view(['PATCH'])
@permission_classes([permissions.IsAuthenticated])
def update_expense_status(request, expense_id):
    # Only managers can update expense status
    if request.user.role != 'MANAGER':
        return Response(
            {'error': 'Only managers can update expense status'}, 
            status=status.HTTP_403_FORBIDDEN
        )
    
    expense = get_object_or_404(Expense, id=expense_id)
    old_status = expense.status
    
    serializer = ExpenseStatusUpdateSerializer(expense, data=request.data, partial=True)
    
    if serializer.is_valid():
        expense = serializer.save()
        
        # Create approval record
        ExpenseApproval.objects.create(
            expense=expense,
            approver=request.user,
            level=1,  # Simple single-level approval for MVP
            status=expense.status,
            comments=request.data.get('comments', '')
        )
        
        # Log audit event
        log_audit_event(
            request.user, 
            expense, 
            'APPROVE' if expense.status == 'APPROVED' else 'REJECT',
            {
                'old_status': old_status,
                'new_status': expense.status,
                'comments': request.data.get('comments', '')
            },
            request
        )
        
        # Return the updated expense
        expense_serializer = ExpenseSerializer(expense)
        return Response(expense_serializer.data)
    
    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

@api_view(['GET'])
@permission_classes([permissions.IsAuthenticated])
def expense_categories(request):
    """Get all active expense categories"""
    categories = ExpenseCategory.objects.filter(is_active=True)
    serializer = ExpenseCategorySerializer(categories, many=True)
    return Response(serializer.data)

@api_view(['POST'])
@permission_classes([permissions.IsAuthenticated])
def suggest_category(request):
    """Get AI category suggestion for expense"""
    vendor = request.data.get('vendor', '')
    description = request.data.get('description', '')
    
    if not vendor and not description:
        return Response({'error': 'Vendor or description required'}, status=400)
    
    category_name, confidence = categorization_service.categorize_expense(vendor, description)
    
    return Response({
        'suggested_category': category_name,
        'confidence': confidence,
        'threshold_met': confidence > 0.5
    })
