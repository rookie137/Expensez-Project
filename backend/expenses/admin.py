from django.contrib import admin
from .models import Expense, Receipt

@admin.register(Expense)
class ExpenseAdmin(admin.ModelAdmin):
    list_display = ('vendor', 'amount', 'currency', 'owner', 'status', 'created_at')
    list_filter = ('status', 'currency', 'created_at')
    search_fields = ('vendor', 'description', 'owner__username')
    readonly_fields = ('created_at', 'updated_at')

@admin.register(Receipt)
class ReceiptAdmin(admin.ModelAdmin):
    list_display = ('expense', 'uploaded_at')
    list_filter = ('uploaded_at',)
