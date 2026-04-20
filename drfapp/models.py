from django.db import models

# Create your models here.

class Student(models.Model):
    name = models.CharField(max_length=100)
    age = models.PositiveIntegerField()
    city = models.CharField(max_length=100)

    def __str__(self):
        return self.name #dunder method, Without this method, if you tried to look at a Student object, Python would show you something ugly and unreadable like this:
#<Student object (1)> With this method, Python shows you the actual name:anam

