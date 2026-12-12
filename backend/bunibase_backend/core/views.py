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

class ExpenseViewSet(viewsets.ModelViewSet):
    queryset = Expense.objects.all().order_by('-date','-id')
    serializer_class = ExpenseSerializer

class FarmActivityViewSet(viewsets.ModelViewSet):
    queryset = FarmActivities.objects.all().order_by('-date', '-id')
    serializer_class = FarmActivitySerializer

class HarvestPayrollViewSet(viewsets.ModelViewSet):
    queryset = HarvestPayroll.objects.all().order_by('-date', '-id')
    serializer_class = HarvestPayrollSerializer