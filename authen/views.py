from django.contrib.auth import authenticate
from rest_framework.decorators import (
    api_view,
    authentication_classes,
    permission_classes
)
from rest_framework.response import Response
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework_simplejwt.authentication import JWTAuthentication

from .serializers import RegisterSerializer
from rest_framework.permissions import IsAuthenticated, AllowAny


# USER REGISTRATION
@api_view(["POST"])
@permission_classes([AllowAny])
def register_user(request):

    serializer = RegisterSerializer(data=request.data)

    if serializer.is_valid():
        serializer.save()

        return Response({
            "message": "Registration successful!",
            "user": serializer.data
        }, status=status.HTTP_201_CREATED)

    return Response(
        serializer.errors,
        status=status.HTTP_400_BAD_REQUEST
    )


# USER LOGIN
@api_view(["POST"])
@permission_classes([AllowAny])
def login_user(request):

    username = request.data.get("username")
    password = request.data.get("password")

    user = authenticate(
        username=username,
        password=password
    )

    if user is not None:
        refresh = RefreshToken.for_user(user)

        return Response({
            "message": "Login successful!",
            "username": user.username,
            "access": str(refresh.access_token),
            "refresh": str(refresh)
        }, status=status.HTTP_200_OK)

    return Response({
        "error": "Invalid username or password."
    }, status=status.HTTP_401_UNAUTHORIZED)


# VIEW USER PROFILE
@api_view(["GET"])
@authentication_classes([JWTAuthentication])
@permission_classes([IsAuthenticated])
def user_profile(request):

    user = request.user

    return Response({
        "id": user.id,
        "username": user.username,
        "email": user.email,
        "date_joined": user.date_joined
    })


# UPDATE USER PROFILE
@api_view(["PUT"])
# @authentication_classes([JWTAuthentication])
# @permission_classes([IsAuthenticated])
def update_profile(request):

    user = request.user

    username = request.data.get("username", user.username)
    email = request.data.get("email", user.email)

    if not username.strip():
        return Response({
            "error": "Username cannot be empty."
        }, status=status.HTTP_400_BAD_REQUEST)

    if user.__class__.objects.exclude(id=user.id).filter(username=username).exists():
        return Response({
            "error": "This username is already taken."
        }, status=status.HTTP_400_BAD_REQUEST)

    user.username = username
    user.email = email
    user.save()

    return Response({
        "message": "Profile updated successfully!",
        "username": user.username,
        "email": user.email
    })


# CHANGE PASSWORD
@api_view(["POST"])
# @authentication_classes([JWTAuthentication])
# @permission_classes([IsAuthenticated])
def change_password(request):

    user = request.user

    old_password = request.data.get("old_password")
    new_password = request.data.get("new_password")

    if not user.check_password(old_password or ""):
        return Response({
            "error": "Current password is incorrect."
        }, status=status.HTTP_400_BAD_REQUEST)

    if not new_password or len(new_password) < 8:
        return Response({
            "error": "New password must contain at least 8 characters."
        }, status=status.HTTP_400_BAD_REQUEST)

    user.set_password(new_password)
    user.save()

    return Response({
        "message": "Password changed successfully!"
    })