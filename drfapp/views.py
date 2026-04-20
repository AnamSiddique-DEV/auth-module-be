from django.shortcuts import render
from .models import Student
from .serializers import StudentSerializer
from rest_framework import filters
from django.contrib.auth.models import User
from django.contrib.auth.tokens import default_token_generator
from django.utils.http import urlsafe_base64_encode, urlsafe_base64_decode
from django.utils.encoding import force_bytes
from django.core.mail import send_mail
from rest_framework import generics, status
from rest_framework.response import Response
from .serializers import RegisterSerializer
from rest_framework.views import APIView
from django.utils.encoding import force_str


from rest_framework.permissions import IsAuthenticated

class StudentListCreateView(generics.ListCreateAPIView):
    queryset = Student.objects.all()
    serializer_class = StudentSerializer
    filter_backends = [filters.SearchFilter]
    search_fields = ['name']
    permission_classes = [IsAuthenticated]

class StudentRetrieveUpdateDestroyView(generics.RetrieveUpdateDestroyAPIView):
    queryset = Student.objects.all()
    serializer_class = StudentSerializer
    permission_classes = [IsAuthenticated]

class RegisterView(generics.CreateAPIView):
    queryset = User.objects.all()
    serializer_class = RegisterSerializer

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()

        # Generate Verification Token
        token = default_token_generator.make_token(user)
        uid = urlsafe_base64_encode(force_bytes(user.pk))
        
        # Create Verification Link
        # Replace 127.0.0.1:8000 with your domain in production
        verify_url = f"http://127.0.0.1:8000/verify-email/{uid}/{token}/"

        # Send "Email" to Console
        send_mail(
            'Verify your email',
            f'Click the link to verify your account: {verify_url}',
            'admin@myapp.com',
            [user.email],
            fail_silently=False,
        )
        print(f"\\n\\n---> Verification Link for {user.username}: {verify_url} <--- \\n\\n")

        return Response(
            {"message": "User registered. Please check your email for the verification link."},
            status=status.HTTP_201_CREATED
        )


class VerifyEmailView(APIView):
    def get(self, request, uidb64, token):
        try:
            # 1. Decode the user ID from the URL
            uid = force_str(urlsafe_base64_decode(uidb64))
            user = User.objects.get(pk=uid)
        except (TypeError, ValueError, OverflowError, User.DoesNotExist):
            user = None

        # 2. Check if the token is valid for this specific user
        if user is not None and default_token_generator.check_token(user, token):
            user.is_active = True # Activate the user
            user.save()
            return Response({"message": "Email verified successfully! You can now login."}, status=status.HTTP_200_OK)
        else:
            return Response({"error": "Invalid or expired link."}, status=status.HTTP_400_BAD_REQUEST)

from rest_framework_simplejwt.views import TokenObtainPairView
from .serializers import EmailTokenObtainPairSerializer

class EmailTokenObtainPairView(TokenObtainPairView):
    serializer_class = EmailTokenObtainPairSerializer