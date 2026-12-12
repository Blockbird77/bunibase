from django.contrib import admin
from .models import FarmInput, Expense, FarmActivities, HarvestPayroll

admin.site.register(FarmInput)
admin.site.register(Expense)
admin.site.register(FarmActivities)
admin.site.register(HarvestPayroll)