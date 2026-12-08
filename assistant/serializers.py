
from rest_framework import serializers

from .models import (
    Task,
    Note,
    Reminder,
    ChatMessage,
    DailyRoutine,
    Habit,
    HabitCompletion,
    Journal
)


class TaskSerializer(serializers.ModelSerializer):
    class Meta:
        model = Task
        exclude = ("user",)


class NoteSerializer(serializers.ModelSerializer):
    class Meta:
        model = Note
        exclude = ("user",)


class ReminderSerializer(serializers.ModelSerializer):
    class Meta:
        model = Reminder
        exclude = ("user",)


class ChatMessageSerializer(serializers.ModelSerializer):
    class Meta:
        model = ChatMessage
        exclude = ("user",)


class DailyRoutineSerializer(serializers.ModelSerializer):
    class Meta:
        model = DailyRoutine
        exclude = ("user",)


class HabitSerializer(serializers.ModelSerializer):
    class Meta:
        model = Habit
        exclude = ("user",)


class HabitCompletionSerializer(serializers.ModelSerializer):
    class Meta:
        model = HabitCompletion
        fields = "__all__"

    def validate_habit(self, habit):
        request = self.context.get("request")

        if request and request.user.is_authenticated:
            if habit.user_id != request.user.id:
                raise serializers.ValidationError(
                    "You cannot access another user's habit."
                )

        return habit

class JournalSerializer(serializers.ModelSerializer):
    class Meta:
        model = Journal
        exclude = ("user",)        
