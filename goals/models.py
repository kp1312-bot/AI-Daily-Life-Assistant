from django.db import models
from django.contrib.auth.models import User


class Goal(models.Model):

    STATUS_CHOICES = [
        ("pending", "Pending"),
        ("in_progress", "In Progress"),
        ("completed", "Completed"),
    ]

    CATEGORY_CHOICES = [
        ("career", "Career"),
        ("education", "Education"),
        ("health", "Health & Fitness"),
        ("financial", "Financial"),
        ("personal", "Personal"),
    ]

    user = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name="goals"
    )

    title = models.CharField(max_length=200)
    description = models.TextField(blank=True)

    # Goal Category
    category = models.CharField(
        max_length=20,
        choices=CATEGORY_CHOICES,
        default="personal"
    )

    target_date = models.DateField(null=True, blank=True)
    progress = models.PositiveIntegerField(default=0)

    status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default="pending"
    )

    # Reminder Settings
    reminder_enabled = models.BooleanField(default=False)
    reminder_days_before = models.PositiveIntegerField(default=1)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def save(self, *args, **kwargs):
        self.progress = min(100, max(0, self.progress))

        if self.progress == 100:
            self.status = "completed"
        elif self.progress > 0:
            self.status = "in_progress"
        else:
            self.status = "pending"

        super().save(*args, **kwargs)

    def __str__(self):
        return self.title