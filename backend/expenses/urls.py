from django.urls import path
from .views import (
    ExpenseListCreateView, ManagerPendingExpensesView, update_expense_status,
    EnhancedExpenseDetailView, FraudDetectionView, AnalyticsDashboardView,
    OCRProcessingView, expense_categories, suggest_category
)

urlpatterns = [
    # Core expense endpoints
    path('expenses/', ExpenseListCreateView.as_view(), name='expense-list-create'),
    path('expenses/<int:pk>/', EnhancedExpenseDetailView.as_view(), name='expense-detail'),
    
    # Manager endpoints
    path('manager/pending-expenses/', ManagerPendingExpensesView.as_view(), name='manager-pending-expenses'),
    path('manager/expenses/<int:expense_id>/', update_expense_status, name='update-expense-status'),
    path('manager/fraud-detection/', FraudDetectionView.as_view(), name='fraud-detection'),
    
    # Analytics endpoints
    path('analytics/dashboard/', AnalyticsDashboardView.as_view(), name='analytics-dashboard'),
    
    # AI-powered endpoints
    path('ai/ocr-process/', OCRProcessingView.as_view(), name='ocr-process'),
    path('ai/suggest-category/', suggest_category, name='suggest-category'),
    
    # Utility endpoints
    path('categories/', expense_categories, name='expense-categories'),
]
