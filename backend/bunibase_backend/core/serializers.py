from rest_framework import serializers
from .models import FarmInput, Expense, FarmActivities, HarvestPayroll

class FarmInputSerializer(serializers.ModelSerializer):
    class Meta:
        model = FarmInput
        fields = '__all__'

class ExpenseSerializer(serializers.ModelSerializer):
    class Meta:
        model = Expense
        fields = '__all__'

class FarmActivitySerializer(serializers.ModelSerializer):
    input_name = serializers.ReadOnlyField(source='input_used.name')

    class Meta:
        model = FarmActivities
        fields = '__all__'

class HarvestPayrollSerializer(serializers.ModelSerializer):
    class Meta:
        model = HarvestPayroll
        fields = '__all__'
        read_only_fields = ['total_payout']