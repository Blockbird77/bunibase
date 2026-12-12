from django.contrib import admin
from django.urls import path, include
from rest_framework.routers import DefaultRouter
from core.views import (
    FarmInputViewSet,
    ExpenseViewSet,
    FarmActivityViewSet,
    HarvestPayrollViewSet,
)

router = DefaultRouter()
router.register(r'inputs', FarmInputViewSet)
router.register(r'expenses', ExpenseViewSet)
router.register(r'activities', FarmActivityViewSet)
router.register(r'payroll', HarvestPayrollViewSet)

urlpatterns = [
    path('admin/', admin.site.urls),
    path('api/', include(router.urls)),
]
