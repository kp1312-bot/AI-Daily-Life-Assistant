from django.urls import path, include
from . import views
from rest_framework.routers import DefaultRouter
from .views import (
    TaskViewSet,
    NoteViewSet,
    ReminderViewSet,
    ChatMessageViewSet,
    DailyRoutineViewSet,
    HabitViewSet,
    HabitCompletionViewSet,
    JournalViewSet
)

router = DefaultRouter()

router.register("tasks", TaskViewSet, basename="task")
router.register("notes", NoteViewSet, basename="note")
router.register("reminders", ReminderViewSet, basename="reminder")
router.register("chat", ChatMessageViewSet, basename="chat")
router.register("daily-routines", DailyRoutineViewSet, basename="daily-routine")
router.register("habits", HabitViewSet, basename="habit")
router.register("habit-completions", HabitCompletionViewSet, basename="habit-completion")
router.register("journals", JournalViewSet, basename="journal")


urlpatterns = [
    path('api/', include(router.urls)),
    path('', views.home, name='home'),

    path('task/', views.task_list, name='task_list'),
    path('task-suggestions/', views.task_suggestions, name='task_suggestions'),

    path('task/<int:task_id>/complete/', views.complete_task, name='complete_task'),
    path('task/<int:task_id>/delete/', views.delete_task, name='delete_task'),

    path('notes/', views.note_list, name='note_list'),
    path('reminders/', views.reminder_list, name='reminder_list'),
    path('chat/', views.chat_list, name='chat_list'),
    path('daily-routine/', views.daily_routine, name='daily_routine'),

    path('summarize-note/', views.summarize_note, name='summarize_note'),
    path('english-assistant/', views.english_assistant, name='english_assistant'),

    path(
    'api/english-interview/evaluate/',
    views.english_interview_evaluate,
    name='english_interview_evaluate'
),

path(
    'api/english-speaking/analyze/',
    views.english_speaking_analyze,
    name='english_speaking_analyze'
),
]