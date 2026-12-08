from django.urls import path
from . import views

urlpatterns = [

    # Goal List and Create
    path(
        "",
        views.GoalListCreateView.as_view(),
        name="goal-list-create"
    ),

    # Goal Update and Delete
    path(
        "<int:pk>/",
        views.GoalDetailView.as_view(),
        name="goal-detail"
    ),

    # Goal Reminders
    path(
        "reminders/",
        views.GoalReminderView.as_view(),
        name="goal-reminders"
    ),

]