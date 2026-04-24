from django.urls import path
from django.views.generic import TemplateView
from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView
from .views import (
    RegisterView, VerifyEmailView, StudentListCreateView, StudentRetrieveUpdateDestroyView, 
    EmailTokenObtainPairView, PatientListCreateView, PatientDetailView, BMIRecordListCreateView, BMIRecordDetailView
)

urlpatterns = [
    path('', TemplateView.as_view(template_name='index.html'), name='home'),
    path('register/', RegisterView.as_view(), name='register'),
    path('verify-email/<str:uidb64>/<str:token>/', VerifyEmailView.as_view(), name='verify-email'),
    path('login/', EmailTokenObtainPairView.as_view(), name='login'),
    path('login/refresh/', TokenRefreshView.as_view(), name='login_refresh'),
    path('students/', StudentListCreateView.as_view(), name='student-list'),
    path('students/<int:pk>/', StudentRetrieveUpdateDestroyView.as_view(), name='student-detail'),
    path('patients/', PatientListCreateView.as_view(), name='patient-list'),
    path('patients/<int:pk>/', PatientDetailView.as_view(), name='patient-detail'),
    path('patients/<int:patient_id>/bmi/', BMIRecordListCreateView.as_view(), name='bmi-record-list'),
    path('patients/<int:patient_id>/bmi/<int:pk>/', BMIRecordDetailView.as_view(), name='bmi-record-detail'),
]