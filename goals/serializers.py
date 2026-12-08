from rest_framework import serializers
from .models import Goal


class GoalSerializer(serializers.ModelSerializer):

    class Meta:
        model = Goal

        fields = [
            "id",
            "title",
            "description",
            "category",
            "target_date",
            "progress",
            "status",
            "reminder_enabled",
            "reminder_days_before",
            "created_at",
            "updated_at",
        ]

        read_only_fields = [
            "id",
            "status",
            "created_at",
            "updated_at",
        ]

    def validate_progress(self, value):

        if value < 0 or value > 100:
            raise serializers.ValidationError(
                "Progress must be between 0 and 100."
            )

        return value

    def validate_reminder_days_before(self, value):

        if value > 365:
            raise serializers.ValidationError(
                "Reminder days cannot be more than 365."
            )

        return value