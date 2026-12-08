
from django.db import models
from django.conf import settings
from django.utils import timezone


class Task(models.Model):
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        null=True,
        blank=True,
        related_name="tasks"
    )

    title = models.CharField(max_length=200)
    description = models.TextField(blank=True)
    is_completed = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    due_date = models.DateTimeField(null=True, blank=True)
    priority = models.CharField(max_length=20, default="Medium")
    completed_at = models.DateTimeField(null=True, blank=True)

    def __str__(self):
        return self.title


class Habit(models.Model):
    CATEGORY_CHOICES = [
        ("Health", "Health"),
        ("Fitness", "Fitness"),
        ("Study", "Study"),
        ("Work", "Work"),
        ("Personal", "Personal"),
    ]

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        null=True,
        blank=True,
        related_name="habits"
    )

    name = models.CharField(max_length=200)
    description = models.TextField(blank=True)
    category = models.CharField(
        max_length=50,
        choices=CATEGORY_CHOICES,
        default="Personal"
    )
    target_days = models.PositiveIntegerField(default=7)
    reminder_time = models.TimeField(null=True, blank=True)
    reminder_enabled = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    is_active = models.BooleanField(default=True)

    def __str__(self):
        return self.name


class HabitCompletion(models.Model):
    habit = models.ForeignKey(
        Habit,
        on_delete=models.CASCADE,
        related_name="completions"
    )

    completed_on = models.DateField(default=timezone.localdate)
    completed_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ("habit", "completed_on")
        ordering = ["-completed_on"]

    def __str__(self):
        return f"{self.habit.name} - {self.completed_on}"


class Note(models.Model):
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        null=True,
        blank=True,
        related_name="assistant_notes"
    )

    title = models.CharField(max_length=200)
    content = models.TextField()
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return self.title


class Reminder(models.Model):
    CATEGORY_CHOICES = [
        ("Personal", "Personal"),
        ("Study", "Study"),
        ("Work", "Work"),
        ("Health", "Health"),
        ("Fitness", "Fitness"),
        ("Other", "Other"),
    ]

    PRIORITY_CHOICES = [
        ("Low", "Low"),
        ("Medium", "Medium"),
        ("High", "High"),
    ]

    REPEAT_CHOICES = [
        ("None", "None"),
        ("Daily", "Daily"),
        ("Weekly", "Weekly"),
        ("Monthly", "Monthly"),
    ]

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        null=True,
        blank=True,
        related_name="reminders"
    )

    title = models.CharField(max_length=200)
    description = models.TextField(blank=True)
    reminder_time = models.DateTimeField()

    category = models.CharField(
        max_length=50,
        choices=CATEGORY_CHOICES,
        default="Personal"
    )

    priority = models.CharField(
        max_length=20,
        choices=PRIORITY_CHOICES,
        default="Medium"
    )

    repeat = models.CharField(
        max_length=20,
        choices=REPEAT_CHOICES,
        default="None"
    )

    is_completed = models.BooleanField(default=False)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    completed_at = models.DateTimeField(null=True, blank=True)

    def __str__(self):
        return self.title


class ChatMessage(models.Model):
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        null=True,
        blank=True,
        related_name="chat_messages"
    )

    user_message = models.TextField()
    ai_response = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.user_message[:50]


class DailyRoutine(models.Model):
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        null=True,
        blank=True,
        related_name="daily_routines"
    )

    user_goal = models.TextField()
    routine_plan = models.TextField()
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.user_goal

class Journal(models.Model):
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="journals"
    )

    title = models.CharField(max_length=200)
    content = models.TextField()

    mood = models.CharField(
        max_length=50,
        blank=True,
        default=""
    )

    journal_date = models.DateField(default=timezone.localdate)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-journal_date", "-created_at"]

    def __str__(self):
        return self.title        
