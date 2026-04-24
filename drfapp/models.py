from django.db import models
from django.contrib.auth.models import User

# Create your models here.

class Student(models.Model):
    name = models.CharField(max_length=100)
    age = models.PositiveIntegerField()
    city = models.CharField(max_length=100)

    def __str__(self):
        return self.name #dunder method, Without this method, if you tried to look at a Student object, Python would show you something ugly and unreadable like this:
#<Student object (1)> With this method, Python shows you the actual name:anam


class Patient(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='patients')
    first_name = models.CharField(max_length=100)
    last_name = models.CharField(max_length=100)
    date_of_birth = models.DateField(null=True, blank=True)
    gender = models.CharField(max_length=10, choices=[('M', 'Male'), ('F', 'Female'), ('O', 'Other')], default='O')
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.first_name} {self.last_name}"

class BMIRecord(models.Model):
    patient = models.ForeignKey(Patient, on_delete=models.CASCADE, related_name='bmi_records')
    height = models.FloatField(help_text="Height in meters (e.g., 1.75)")
    weight = models.FloatField(help_text="Weight in kilograms (e.g., 70.5)")
    bmi_value = models.FloatField()
    recorded_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"BMI {self.bmi_value} for {self.patient.first_name} on {self.recorded_at.strftime('%Y-%m-%d')}"
