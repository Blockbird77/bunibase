from decimal import Decimal
from django.db import models
from django.utils import timezone

class FarmInput(models.Model):
    CATEGORY_CHOICES = [
        ('Fertilizer', 'Fertilizer'),
        ('Pesticide', 'Pesticide'),
        ('Seeds/Seedlings', 'Seeds/Seedlings'),
        ('Other', 'Other'),
    ]

    name = models.CharField(max_length=100)
    category = models.CharField(max_length=50, choices=CATEGORY_CHOICES, default='Fertilizer')
    quantity_in_stock = models.DecimalField(max_digits=10, decimal_places=2)
    unit = models.CharField(max_length=20, default='kg')
    unit_cost = models.DecimalField(max_digits=10, decimal_places=2)
    created_at = models.DateTimeField(auto_now_add=True)
    is_deleted = models.BooleanField(default=False)
    deleted_at = models.DateTimeField(null=True, blank=True)

    def save(self, *args, **kwargs):
        is_new = self.pk is None
        super().save(*args, **kwargs)
        # Automatically record expense when new stock is added
        if is_new and self.quantity_in_stock > 0 and self.unit_cost > 0:
            Expense.objects.create(
                title=f"Purchased {self.quantity_in_stock} {self.unit} of {self.name}",
                category='Input Purchase',
                amount=self.quantity_in_stock * self.unit_cost,
                date=timezone.now(),
            )

    def __str__(self):
        return f"{self.name} ({self.quantity_in_stock} {self.unit})"

class Expense(models.Model):
    CATEGORY_CHOICES = [
        ('Input Purchase', 'Input Purchase'),
        ('Labour', 'Labour'),
        ('Equipment', 'Equipment'),
        ('Transport', 'Transport'),
        ('Other', 'Other'),
    ]

    title = models.CharField(max_length=150)
    category = models.CharField(max_length=50, choices=CATEGORY_CHOICES, default='Other')
    amount = models.DecimalField(max_digits=12, decimal_places=2)
    date = models.DateTimeField(default=timezone.now)
    notes = models.TextField(blank=True, null=True)
    # Audit fields: keeps original entries permanent even when deleted from dashboard
    is_deleted = models.BooleanField(default=False)
    deleted_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ['-date', '-id']

    def delete(self, *args, **kwargs):
        # Soft delete so records remain in an original entries tab
        self.is_deleted = True
        self.deleted_at = timezone.now()
        self.save

    def __str__(self):
        return f"{self.title} - KES {self.amount}"

class FarmActivities(models.Model):
    ACTIVITY_CHOICES = [
        ('Tree Planting', 'Tree Planting'),
        ('Pruning', 'Pruning'),
        ('Harvesting', 'Harvesting'),
        ('Spraying', 'Spraying'),
        ('Fertilizer Application', 'Fertilizer Application'),
        ('Weeding', 'Weeding'),
    ]

    activity_type = models.CharField(max_length=50, choices=ACTIVITY_CHOICES)
    date = models.DateTimeField(default=timezone.now)
    input_used = models.ForeignKey(
        FarmInput, on_delete=models.SET_NULL, null=True, blank=True, related_name='usages'
    )
    quantity_used = models.DecimalField(max_digits=10, decimal_places=2, default=Decimal('0.00'))
    notes = models.TextField(blank=True, null=True)

    class Meta:
        ordering = ['-date', '-id']

    def save(self, *args, **kwargs):
        is_new = self.pk is None
        super().save(*args, **kwargs)
        # Deduct used quantity from FarmInput stock
        if is_new and self.input_used and self.quantity_used > 0:
            self.input_used.quantity_in_stock = max(
                Decimal('0.00'), self.input_used.quantity_in_stock - self.quantity_used
            )
            self.input_used.save()

    def __str__(self):
        return f"{self.activity_type} on { self.date}"

class HarvestPayroll(models.Model):
    labourer_name = models.CharField(max_length=100)
    date = models.DateTimeField(default=timezone.now)
    kilos_picked = models.DecimalField(max_digits=10, decimal_places=2)
    rate_per_kg = models.DecimalField(max_digits=10, decimal_places=2)
    total_payout = models.DecimalField(max_digits=12, decimal_places=2, editable=False, default=Decimal('0.00'))
    is_paid = models.BooleanField(default=False)

    class Meta:
        ordering = ['-date', '-id']

    def save(self, *args, **kwargs):
        # Auto-calculate exact wage payout
        self.total_payout = self.kilos_picked * self.rate_per_kg
        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.labourer_name} - {self.kilos_picked}"