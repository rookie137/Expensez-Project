from django.core.management.base import BaseCommand
from accounts.models import User
from expenses.models import Expense
from decimal import Decimal

class Command(BaseCommand):
    help = 'Create test users and sample data for ExpenseEZ'

    def handle(self, *args, **options):
        # Create manager user (admin already exists)
        self.stdout.write('Creating test users...')
        
        # Create employee user
        employee, created = User.objects.get_or_create(
            username='employee',
            defaults={
                'email': 'employee@example.com',
                'first_name': 'John',
                'last_name': 'Doe',
                'role': 'EMPLOYEE'
            }
        )
        if created:
            employee.set_password('employee123')
            employee.save()
            self.stdout.write(f'Created employee user: {employee.username}')
        else:
            self.stdout.write(f'Employee user already exists: {employee.username}')

        # Create another employee
        employee2, created = User.objects.get_or_create(
            username='jane',
            defaults={
                'email': 'jane@example.com',
                'first_name': 'Jane',
                'last_name': 'Smith',
                'role': 'EMPLOYEE'
            }
        )
        if created:
            employee2.set_password('jane123')
            employee2.save()
            self.stdout.write(f'Created employee user: {employee2.username}')
        else:
            self.stdout.write(f'Employee user already exists: {employee2.username}')

        # Create sample expenses
        self.stdout.write('Creating sample expenses...')
        
        sample_expenses = [
            {
                'owner': employee,
                'amount': Decimal('25.50'),
                'currency': 'USD',
                'vendor': 'Starbucks',
                'description': 'Coffee meeting with client',
                'status': 'PENDING'
            },
            {
                'owner': employee,
                'amount': Decimal('45.00'),
                'currency': 'USD',
                'vendor': 'Uber',
                'description': 'Transportation to client office',
                'status': 'APPROVED'
            },
            {
                'owner': employee2,
                'amount': Decimal('120.00'),
                'currency': 'USD',
                'vendor': 'Amazon',
                'description': 'Office supplies for project',
                'status': 'PENDING'
            },
            {
                'owner': employee2,
                'amount': Decimal('85.75'),
                'currency': 'USD',
                'vendor': 'Restaurant',
                'description': 'Team lunch meeting',
                'status': 'REJECTED'
            }
        ]

        for expense_data in sample_expenses:
            expense, created = Expense.objects.get_or_create(
                owner=expense_data['owner'],
                vendor=expense_data['vendor'],
                amount=expense_data['amount'],
                defaults=expense_data
            )
            if created:
                self.stdout.write(f'Created expense: {expense.vendor} - ${expense.amount}')

        self.stdout.write(
            self.style.SUCCESS('Successfully created test users and sample data!')
        )
        self.stdout.write('\nTest Credentials:')
        self.stdout.write('Manager: admin / admin123')
        self.stdout.write('Employee: employee / employee123')
        self.stdout.write('Employee: jane / jane123')
