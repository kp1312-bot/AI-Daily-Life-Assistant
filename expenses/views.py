from django.shortcuts import render

# Create your views here.
from rest_framework import generics
from rest_framework.permissions import IsAuthenticated
from rest_framework_simplejwt.authentication import JWTAuthentication

from .models import Transaction
from .serializers import TransactionSerializer


# GET all transactions and ADD a new transaction
class TransactionListCreateView(generics.ListCreateAPIView):

    serializer_class = TransactionSerializer

    authentication_classes = [JWTAuthentication]
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return Transaction.objects.filter(
            user=self.request.user
        ).order_by("-date", "-created_at")

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)


# GET, UPDATE and DELETE a single transaction
class TransactionDetailView(generics.RetrieveUpdateDestroyAPIView):

    serializer_class = TransactionSerializer

    authentication_classes = [JWTAuthentication]
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return Transaction.objects.filter(
            user=self.request.user
        )