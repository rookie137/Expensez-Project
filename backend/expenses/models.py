from django.db import models
from django.conf import settings
from django.core.validators import MinValueValidator, MaxValueValidator
import json

class ExpenseCategory(models.Model):
    """AI-powered expense categories"""
    name = models.CharField(max_length=100, unique=True)
    description = models.TextField(blank=True)
    keywords = models.JSONField(default=list, help_text="Keywords for AI categorization")
    parent = models.ForeignKey('self', on_delete=models.CASCADE, null=True, blank=True)
    is_active = models.BooleanField(default=True)
    
    class Meta:
        verbose_name_plural = "Expense Categories"
    
    def __str__(self):
        return self.name

class ApprovalWorkflow(models.Model):
    """Multi-level approval workflow"""
    name = models.CharField(max_length=100)
    description = models.TextField(blank=True)
    min_amount = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    max_amount = models.DecimalField(max_digits=10, decimal_places=2, null=True, blank=True)
    approval_levels = models.JSONField(default=list, help_text="List of approval levels with roles")
    is_active = models.BooleanField(default=True)
    
    def __str__(self):
        return f"{self.name} (${self.min_amount} - ${self.max_amount or 'unlimited'})"

class Expense(models.Model):
    STATUS_CHOICES = [
        ('PENDING', 'Pending'),
        ('APPROVED', 'Approved'),
        ('REJECTED', 'Rejected'),
        ('UNDER_REVIEW', 'Under Review'),
        ('FLAGGED', 'Flagged for Review'),
    ]
    
    PRIORITY_CHOICES = [
        ('LOW', 'Low'),
        ('MEDIUM', 'Medium'),
        ('HIGH', 'High'),
        ('URGENT', 'Urgent'),
    ]
    
    owner = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='expenses'
    )
    amount = models.DecimalField(max_digits=10, decimal_places=2)
    currency = models.CharField(max_length=3, default='USD')
    vendor = models.CharField(max_length=100)
    description = models.TextField()
    status = models.CharField(
        max_length=15,
        choices=STATUS_CHOICES,
        default='PENDING'
    )
    priority = models.CharField(
        max_length=10,
        choices=PRIORITY_CHOICES,
        default='MEDIUM'
    )
    
    # AI-powered features
    category = models.ForeignKey(
        ExpenseCategory,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        help_text="AI-suggested category"
    )
    ai_confidence = models.FloatField(
        default=0.0,
        validators=[MinValueValidator(0.0), MaxValueValidator(1.0)],
        help_text="AI confidence score for categorization"
    )
    fraud_score = models.FloatField(
        default=0.0,
        validators=[MinValueValidator(0.0), MaxValueValidator(1.0)],
        help_text="AI fraud detection score"
    )
    
    # Workflow and approval
    workflow = models.ForeignKey(
        ApprovalWorkflow,
        on_delete=models.SET_NULL,
        null=True,
        blank=True
    )
    current_approval_level = models.IntegerField(default=0)
    
    # Enhanced metadata
    business_purpose = models.TextField(blank=True, help_text="Business justification")
    project_code = models.CharField(max_length=50, blank=True)
    location = models.CharField(max_length=200, blank=True)
    expense_date = models.DateField(null=True, blank=True)
    
    # OCR extracted data
    ocr_data = models.JSONField(default=dict, blank=True, help_text="OCR extracted receipt data")
    
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['status', 'created_at']),
            models.Index(fields=['owner', 'status']),
            models.Index(fields=['fraud_score']),
        ]
    
    def __str__(self):
        return f"{self.vendor} - ${self.amount} ({self.status})"
    
    @property
    def is_high_risk(self):
        """Check if expense is high risk based on fraud score"""
        return self.fraud_score > 0.7
    
    @property
    def requires_additional_approval(self):
        """Check if expense requires additional approval"""
        return self.amount > 1000 or self.is_high_risk

class Receipt(models.Model):
    expense = models.ForeignKey(
        Expense,
        on_delete=models.CASCADE,
        related_name='receipts'
    )
    image = models.ImageField(upload_to='receipts/')
    uploaded_at = models.DateTimeField(auto_now_add=True)
    
    # OCR processing status
    ocr_processed = models.BooleanField(default=False)
    ocr_text = models.TextField(blank=True, help_text="Extracted text from OCR")
    ocr_confidence = models.FloatField(default=0.0)
    
    # File metadata
    file_size = models.IntegerField(null=True, blank=True)
    file_type = models.CharField(max_length=50, blank=True)
    
    def __str__(self):
        return f"Receipt for {self.expense}"

class ExpenseApproval(models.Model):
    """Track approval history and multi-level approvals"""
    expense = models.ForeignKey(
        Expense,
        on_delete=models.CASCADE,
        related_name='approvals'
    )
    approver = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='approved_expenses'
    )
    level = models.IntegerField(help_text="Approval level in workflow")
    status = models.CharField(
        max_length=10,
        choices=[
            ('APPROVED', 'Approved'),
            ('REJECTED', 'Rejected'),
            ('PENDING', 'Pending'),
        ]
    )
    comments = models.TextField(blank=True)
    approved_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        unique_together = ['expense', 'level']
        ordering = ['level', 'approved_at']

class ExpenseAnalytics(models.Model):
    """Store analytics data for performance optimization"""
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='analytics'
    )
    month = models.DateField()
    total_expenses = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    expense_count = models.IntegerField(default=0)
    avg_expense_amount = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    top_categories = models.JSONField(default=dict)
    fraud_incidents = models.IntegerField(default=0)
    
    class Meta:
        unique_together = ['user', 'month']
        ordering = ['-month']

class AuditLog(models.Model):
    """Comprehensive audit logging for compliance"""
    ACTION_CHOICES = [
        ('CREATE', 'Created'),
        ('UPDATE', 'Updated'),
        ('DELETE', 'Deleted'),
        ('APPROVE', 'Approved'),
        ('REJECT', 'Rejected'),
        ('VIEW', 'Viewed'),
    ]
    
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='audit_logs'
    )
    expense = models.ForeignKey(
        Expense,
        on_delete=models.CASCADE,
        related_name='audit_logs',
        null=True,
        blank=True
    )
    action = models.CharField(max_length=10, choices=ACTION_CHOICES)
    details = models.JSONField(default=dict)
    ip_address = models.GenericIPAddressField(null=True, blank=True)
    user_agent = models.TextField(blank=True)
    timestamp = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        ordering = ['-timestamp']
