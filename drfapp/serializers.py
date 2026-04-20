from rest_framework import serializers
from .models import Student
from django.contrib.auth.models import User
class StudentSerializer(serializers.ModelSerializer):
    class Meta:
        model = Student
        fields = '__all__'


class RegisterSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True)

    class Meta:
        model = User
        fields = ( 'email', 'password')
    def create(self, validated_data):
        # Create user but keep them inactive until email is verified
        user = User.objects.create_user(
            username=validated_data['email'],
            email=validated_data['email'],
            password=validated_data['password'],
            is_active=False  # Crucial: User cannot login yet
        )
        return user

from rest_framework_simplejwt.serializers import TokenObtainPairSerializer
from django.contrib.auth import authenticate
from rest_framework import exceptions

class EmailTokenObtainPairSerializer(TokenObtainPairSerializer):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        self.fields['email'] = serializers.EmailField(required=True)
        # Remove username entirely since we just want email
        if 'username' in self.fields:
            del self.fields['username']

    def validate(self, attrs):
        email = attrs.get('email')
        password = attrs.get('password')
        
        # Django's default authentication expects 'username', but since we saved 
        # the email in the username field during registration, this works flawlessly!
        user = authenticate(request=self.context.get('request'), username=email, password=password)
        
        if user is None or not user.is_active:
            raise exceptions.AuthenticationFailed('No active account found with the given credentials')

        self.user = user
        refresh = self.get_token(self.user)

        data = {
            'refresh': str(refresh),
            'access': str(refresh.access_token),
        }
        return data