"""
Management command to set up AI-powered expense categories and sample data
"""
from django.core.management.base import BaseCommand
from django.contrib.auth import get_user_model
from expenses.models import ExpenseCategory, Expense, ApprovalWorkflow
from decimal import Decimal
import random
from datetime import datetime, timedelta

User = get_user_model()

class Command(BaseCommand):
    help = 'Set up AI-powered expense categories and enhanced sample data'

    def handle(self, *args, **options):
        self.stdout.write('Setting up AI-powered expense system...')
        
        # Create expense categories with AI keywords
        self.create_expense_categories()
        
        # Create approval workflows
        self.create_approval_workflows()
        
        # Create enhanced sample data
        self.create_sample_expenses()
        
        self.stdout.write(
            self.style.SUCCESS('Successfully set up AI-powered expense system!')
        )

    def create_expense_categories(self):
        """Create expense categories with AI keywords for categorization"""
        categories_data = [
            {
                'name': 'Transportation',
                'description': 'Travel and transportation expenses',
                'keywords': ['uber', 'lyft', 'taxi', 'flight', 'airline', 'bus', 'train', 'metro', 'parking', 'gas', 'fuel', 'mileage']
            },
            {
                'name': 'Meals & Entertainment',
                'description': 'Business meals and entertainment',
                'keywords': ['restaurant', 'dinner', 'lunch', 'breakfast', 'coffee', 'starbucks', 'food', 'catering', 'entertainment', 'client dinner']
            },
            {
                'name': 'Office Supplies',
                'description': 'Office equipment and supplies',
                'keywords': ['amazon', 'staples', 'office depot', 'supplies', 'paper', 'pens', 'laptop', 'monitor', 'keyboard', 'mouse', 'printer']
            },
            {
                'name': 'Software & Subscriptions',
                'description': 'Software licenses and subscriptions',
                'keywords': ['software', 'license', 'subscription', 'saas', 'adobe', 'microsoft', 'google', 'slack', 'zoom', 'figma', 'github']
            },
            {
                'name': 'Marketing & Advertising',
                'description': 'Marketing and advertising expenses',
                'keywords': ['marketing', 'advertising', 'facebook ads', 'google ads', 'promotion', 'campaign', 'social media', 'billboard']
            },
            {
                'name': 'Training & Education',
                'description': 'Training courses and educational materials',
                'keywords': ['training', 'course', 'education', 'conference', 'workshop', 'certification', 'udemy', 'coursera', 'book']
            },
            {
                'name': 'Telecommunications',
                'description': 'Phone and internet services',
                'keywords': ['phone', 'mobile', 'internet', 'wifi', 'telecom', 'verizon', 'att', 'sprint', 'tmobile']
            },
            {
                'name': 'Professional Services',
                'description': 'Legal, consulting, and professional services',
                'keywords': ['legal', 'lawyer', 'consultant', 'accounting', 'audit', 'professional', 'service', 'contractor']
            },
            {
                'name': 'Utilities',
                'description': 'Utility bills and services',
                'keywords': ['electricity', 'gas', 'water', 'utility', 'bill', 'energy', 'power']
            },
            {
                'name': 'Miscellaneous',
                'description': 'Other business expenses',
                'keywords': ['other', 'misc', 'miscellaneous', 'various', 'general']
            }
        ]
        
        for category_data in categories_data:
            category, created = ExpenseCategory.objects.get_or_create(
                name=category_data['name'],
                defaults={
                    'description': category_data['description'],
                    'keywords': category_data['keywords']
                }
            )
            if created:
                self.stdout.write(f'Created category: {category.name}')
            else:
                # Update keywords if category exists
                category.keywords = category_data['keywords']
                category.description = category_data['description']
                category.save()
                self.stdout.write(f'Updated category: {category.name}')

    def create_approval_workflows(self):
        """Create approval workflows for different expense amounts"""
        workflows_data = [
            {
                'name': 'Standard Approval',
                'description': 'Standard single-level approval for expenses under $1000',
                'min_amount': Decimal('0.00'),
                'max_amount': Decimal('999.99'),
                'approval_levels': [
                    {'level': 1, 'role': 'MANAGER', 'required': True}
                ]
            },
            {
                'name': 'High-Value Approval',
                'description': 'Multi-level approval for expenses $1000 and above',
                'min_amount': Decimal('1000.00'),
                'max_amount': None,
                'approval_levels': [
                    {'level': 1, 'role': 'MANAGER', 'required': True},
                    {'level': 2, 'role': 'DIRECTOR', 'required': True}
                ]
            }
        ]
        
        for workflow_data in workflows_data:
            workflow, created = ApprovalWorkflow.objects.get_or_create(
                name=workflow_data['name'],
                defaults=workflow_data
            )
            if created:
                self.stdout.write(f'Created workflow: {workflow.name}')

    def create_sample_expenses(self):
        """Create diverse sample expenses with realistic data"""
        
        # Get or create users
        try:
            employee = User.objects.get(username='employee')
        except User.DoesNotExist:
            self.stdout.write('Employee user not found. Please run create_test_users first.')
            return
        
        try:
            jane = User.objects.get(username='jane')
        except User.DoesNotExist:
            jane = employee  # Fallback to employee if jane doesn't exist
        
        # Get categories
        categories = {cat.name: cat for cat in ExpenseCategory.objects.all()}
        
        # Sample expense data with varying fraud scores
        sample_expenses = [
            # Normal expenses
            {
                'vendor': 'Starbucks',
                'description': 'Client meeting coffee',
                'amount': Decimal('15.50'),
                'category': 'Meals & Entertainment',
                'owner': employee,
                'business_purpose': 'Client meeting refreshments',
                'location': 'Downtown Office',
                'priority': 'LOW'
            },
            {
                'vendor': 'Uber',
                'description': 'Airport transportation',
                'amount': Decimal('45.00'),
                'category': 'Transportation',
                'owner': employee,
                'business_purpose': 'Business trip transportation',
                'location': 'San Francisco Airport',
                'priority': 'MEDIUM'
            },
            {
                'vendor': 'Amazon Business',
                'description': 'Office supplies - notebooks and pens',
                'amount': Decimal('89.99'),
                'category': 'Office Supplies',
                'owner': jane,
                'business_purpose': 'Team office supplies restocking',
                'project_code': 'PROJ-2024-001',
                'priority': 'LOW'
            },
            {
                'vendor': 'Adobe',
                'description': 'Creative Cloud subscription',
                'amount': Decimal('52.99'),
                'category': 'Software & Subscriptions',
                'owner': jane,
                'business_purpose': 'Design team software license',
                'priority': 'MEDIUM'
            },
            # Potentially suspicious expenses (higher fraud scores)
            {
                'vendor': 'Generic Restaurant',
                'description': 'Business dinner',
                'amount': Decimal('250.00'),  # Round amount
                'category': 'Meals & Entertainment',
                'owner': employee,
                'business_purpose': 'Client entertainment',
                'priority': 'HIGH'
            },
            {
                'vendor': 'Cash Payment',
                'description': 'Taxi fare',
                'amount': Decimal('100.00'),  # Round cash amount
                'category': 'Transportation',
                'owner': employee,
                'business_purpose': 'Emergency transportation',
                'priority': 'MEDIUM'
            },
            # High-value expenses
            {
                'vendor': 'Dell Technologies',
                'description': 'New laptop for development team',
                'amount': Decimal('2499.99'),
                'category': 'Office Supplies',
                'owner': jane,
                'business_purpose': 'Hardware upgrade for increased productivity',
                'project_code': 'TECH-UPGRADE-2024',
                'priority': 'HIGH'
            },
            {
                'vendor': 'Conference Registration',
                'description': 'Tech conference attendance',
                'amount': Decimal('1200.00'),
                'category': 'Training & Education',
                'owner': employee,
                'business_purpose': 'Professional development and networking',
                'priority': 'MEDIUM'
            },
            # Recent expenses with different statuses
            {
                'vendor': 'Microsoft',
                'description': 'Office 365 Business Premium',
                'amount': Decimal('22.00'),
                'category': 'Software & Subscriptions',
                'owner': jane,
                'business_purpose': 'Monthly productivity suite subscription',
                'priority': 'LOW'
            },
            {
                'vendor': 'FedEx',
                'description': 'Urgent document delivery',
                'amount': Decimal('35.75'),
                'category': 'Miscellaneous',
                'owner': employee,
                'business_purpose': 'Contract delivery to client',
                'priority': 'URGENT'
            }
        ]
        
        # Create expenses with realistic dates
        base_date = datetime.now()
        
        for i, expense_data in enumerate(sample_expenses):
            # Vary the creation dates
            days_ago = random.randint(1, 30)
            created_date = base_date - timedelta(days=days_ago)
            
            # Set expense date to a few days before creation
            expense_date = created_date - timedelta(days=random.randint(0, 5))
            
            expense = Expense.objects.create(
                vendor=expense_data['vendor'],
                description=expense_data['description'],
                amount=expense_data['amount'],
                owner=expense_data['owner'],
                business_purpose=expense_data['business_purpose'],
                location=expense_data.get('location', ''),
                project_code=expense_data.get('project_code', ''),
                priority=expense_data['priority'],
                expense_date=expense_date.date(),
                created_at=created_date,
                updated_at=created_date
            )
            
            # Set category if it exists
            if expense_data['category'] in categories:
                expense.category = categories[expense_data['category']]
                expense.ai_confidence = random.uniform(0.7, 0.95)  # High confidence for manual assignment
            
            # Simulate fraud scores based on expense characteristics
            fraud_score = 0.1  # Base low score
            
            # Increase fraud score for suspicious patterns
            if 'cash' in expense_data['vendor'].lower():
                fraud_score += 0.3
            if expense.amount == round(expense.amount) and expense.amount > 50:
                fraud_score += 0.2
            if expense.amount > 1000:
                fraud_score += 0.1
            if 'generic' in expense_data['vendor'].lower():
                fraud_score += 0.4
            
            expense.fraud_score = min(fraud_score, 1.0)
            
            # Set status based on fraud score and amount
            if expense.fraud_score > 0.7:
                expense.status = 'FLAGGED'
            elif expense.amount > 1000:
                expense.status = 'UNDER_REVIEW'
            elif i % 4 == 0:  # Some approved expenses
                expense.status = 'APPROVED'
            elif i % 5 == 0:  # Some rejected expenses
                expense.status = 'REJECTED'
            else:
                expense.status = 'PENDING'
            
            expense.save()
            
            self.stdout.write(f'Created expense: {expense.vendor} - ${expense.amount} (Fraud Score: {expense.fraud_score:.2f})')
        
        self.stdout.write(f'Created {len(sample_expenses)} sample expenses with AI features')
