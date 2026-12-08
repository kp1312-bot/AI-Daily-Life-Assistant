from datetime import date, timedelta

from rest_framework import generics
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from rest_framework_simplejwt.authentication import JWTAuthentication

from .models import Goal
from .serializers import GoalSerializer


# Goal List and Create
class GoalListCreateView(generics.ListCreateAPIView):

    serializer_class = GoalSerializer

    authentication_classes = [JWTAuthentication]

    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return Goal.objects.filter(
            user=self.request.user
        ).order_by("-created_at")

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)


# Goal Update and Delete
class GoalDetailView(generics.RetrieveUpdateDestroyAPIView):

    serializer_class = GoalSerializer

    authentication_classes = [JWTAuthentication]

    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return Goal.objects.filter(
            user=self.request.user
        )


# Goal Reminder API
class GoalReminderView(APIView):

    authentication_classes = [JWTAuthentication]

    permission_classes = [IsAuthenticated]

    def get(self, request):

        today = date.today()

        goals = Goal.objects.filter(
            user=request.user,
            reminder_enabled=True
        ).exclude(
            progress=100
        )

        reminder_goals = []

        for goal in goals:

            if not goal.target_date:
                continue

            reminder_date = (
                goal.target_date -
                timedelta(days=goal.reminder_days_before)
            )

            if today >= reminder_date:
                reminder_goals.append(goal)

        serializer = GoalSerializer(
            reminder_goals,
            many=True
        )

        return Response(serializer.data)