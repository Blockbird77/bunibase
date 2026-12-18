from django.utils import timezone
from rest_framework import viewsets
from .models import FarmInput, Expense, FarmActivities, HarvestPayroll
from .serializers import (
    FarmInputSerializer,
    ExpenseSerializer,
    FarmActivitySerializer,
    HarvestPayrollSerializer,
)

class FarmInputViewSet(viewsets.ModelViewSet):
    queryset = FarmInput.objects.all().order_by('-id')
    serializer_class = FarmInputSerializer

    def perform_destroy(self, instance):
            instance.is_deleted = True
            instance.deleted_at = timezone.now()
            instance.save()

class ExpenseViewSet(viewsets.ModelViewSet):
    queryset = Expense.objects.all().order_by('-date','-id')
    serializer_class = ExpenseSerializer

    def perform_destroy(self, instance):
            instance.is_deleted = True
            instance.deleted_at = timezone.now()
            instance.save()

class FarmActivityViewSet(viewsets.ModelViewSet):
    queryset = FarmActivities.objects.all().order_by('-date', '-id')
    serializer_class = FarmActivitySerializer

class HarvestPayrollViewSet(viewsets.ModelViewSet):
    queryset = HarvestPayroll.objects.all().order_by('-date', '-id')
    serializer_class = HarvestPayrollSerializer