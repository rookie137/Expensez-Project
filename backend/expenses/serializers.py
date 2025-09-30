from rest_framework import serializers
from .models import (
    Expense, Receipt, ExpenseCategory, ExpenseApproval, 
    ExpenseAnalytics, AuditLog
)

class ExpenseCategorySerializer(serializers.ModelSerializer):
    class Meta:
        model = ExpenseCategory
        fields = ('id', 'name', 'description', 'parent')

class ReceiptSerializer(serializers.ModelSerializer):
    class Meta:
        model = Receipt
        fields = (
            'id', 'image', 'uploaded_at', 'ocr_processed', 
            'ocr_text', 'ocr_confidence', 'file_size', 'file_type'
        )
        read_only_fields = ('id', 'uploaded_at', 'ocr_processed', 'ocr_text', 'ocr_confidence')

class ExpenseApprovalSerializer(serializers.ModelSerializer):
    approver_name = serializers.CharField(source='approver.get_full_name', read_only=True)
    
    class Meta:
        model = ExpenseApproval
        fields = (
            'id', 'level', 'status', 'comments', 'approved_at', 
            'approver_name'
        )

class ExpenseSerializer(serializers.ModelSerializer):
    receipts = ReceiptSerializer(many=True, read_only=True)
    receipt_image = serializers.ImageField(write_only=True, required=False)
    owner_name = serializers.CharField(source='owner.get_full_name', read_only=True)
    category_name = serializers.CharField(source='category.name', read_only=True)
    approvals = ExpenseApprovalSerializer(many=True, read_only=True)
    
    # AI-powered fields
    fraud_risk_level = serializers.SerializerMethodField()
    ai_suggestions = serializers.SerializerMethodField()
    
    class Meta:
        model = Expense
        fields = (
            'id', 'amount', 'currency', 'vendor', 'description', 
            'status', 'priority', 'created_at', 'updated_at', 
            'receipts', 'receipt_image', 'owner_name',
            'category', 'category_name', 'ai_confidence', 'fraud_score',
            'business_purpose', 'project_code', 'location', 'expense_date',
            'ocr_data', 'approvals', 'fraud_risk_level', 'ai_suggestions'
        )
        read_only_fields = (
            'id', 'created_at', 'updated_at', 'owner_name', 'category_name',
            'ai_confidence', 'fraud_score', 'ocr_data', 'fraud_risk_level', 'ai_suggestions'
        )
    
    def get_fraud_risk_level(self, obj):
        """Get human-readable fraud risk level"""
        if obj.fraud_score >= 0.8:
            return "CRITICAL"
        elif obj.fraud_score >= 0.6:
            return "HIGH"
        elif obj.fraud_score >= 0.4:
            return "MEDIUM"
        elif obj.fraud_score >= 0.2:
            return "LOW"
        else:
            return "MINIMAL"
    
    def get_ai_suggestions(self, obj):
        """Get AI-powered suggestions for the expense"""
        suggestions = {}
        
        # Category suggestion
        if obj.category and obj.ai_confidence:
            suggestions['category_confidence'] = f"{obj.ai_confidence:.2%}"
        
        # Fraud indicators
        if obj.fraud_score > 0.3:
            suggestions['review_recommended'] = True
            if obj.fraud_score > 0.7:
                suggestions['urgent_review'] = True
        
        # Amount validation
        if obj.amount > 1000:
            suggestions['high_amount_notice'] = True
        
        return suggestions
    
    def create(self, validated_data):
        receipt_image = validated_data.pop('receipt_image', None)
        expense = Expense.objects.create(**validated_data)
        
        if receipt_image:
            Receipt.objects.create(expense=expense, image=receipt_image)
        
        return expense

class ExpenseStatusUpdateSerializer(serializers.ModelSerializer):
    comments = serializers.CharField(required=False, allow_blank=True)
    
    class Meta:
        model = Expense
        fields = ('status', 'comments')
    
    def validate_status(self, value):
        valid_statuses = ['APPROVED', 'REJECTED', 'UNDER_REVIEW', 'FLAGGED']
        if value not in valid_statuses:
            raise serializers.ValidationError(f"Status must be one of: {', '.join(valid_statuses)}")
        return value

class AnalyticsSerializer(serializers.ModelSerializer):
    class Meta:
        model = ExpenseAnalytics
        fields = '__all__'

class AuditLogSerializer(serializers.ModelSerializer):
    user_name = serializers.CharField(source='user.get_full_name', read_only=True)
    expense_details = serializers.SerializerMethodField()
    
    class Meta:
        model = AuditLog
        fields = (
            'id', 'action', 'timestamp', 'user_name', 
            'expense_details', 'details', 'ip_address'
        )
    
    def get_expense_details(self, obj):
        if obj.expense:
            return f"{obj.expense.vendor} - ${obj.expense.amount}"
        return None

class ExpenseDetailSerializer(ExpenseSerializer):
    """Extended serializer with additional details for single expense view"""
    audit_logs = AuditLogSerializer(many=True, read_only=True)
    
    class Meta(ExpenseSerializer.Meta):
        fields = ExpenseSerializer.Meta.fields + ('audit_logs',)
