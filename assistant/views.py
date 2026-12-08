import os
import csv
import calendar

from io import BytesIO

from django.conf import settings
from django.utils import timezone
from django.shortcuts import get_object_or_404

from rest_framework import viewsets, filters
from rest_framework.decorators import (
    api_view,
    permission_classes,
    action
)
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from google import genai
from google.genai import types

from docx import Document
from openpyxl import load_workbook
from tavily import TavilyClient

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

from .serializers import (
    TaskSerializer,
    NoteSerializer,
    ReminderSerializer,
    ChatMessageSerializer,
    DailyRoutineSerializer,
    HabitSerializer,
    HabitCompletionSerializer,
    JournalSerializer
)
from rest_framework.permissions import AllowAny

@api_view(['GET'])
@permission_classes([AllowAny])
def home(request):

    return Response({
        "message": "Welcome to the AI Daily Life Assistant API!",
        "features": [
            "AI Chat",
            "Daily Planner",
            "Reminder",
            "Notes",
            "Job Assistant"
        ]
    })


# =====================================================
# PUBLIC HOME API
# =====================================================

@api_view(['GET'])
@permission_classes([AllowAny])
def home(request):

    return Response({
        "message": "Welcome to the AI Daily Life Assistant API!",
        "features": [
            "AI Chat",
            "Daily Planner",
            "Reminder",
            "Notes",
            "Job Assistant"
        ]
    })


# =====================================================
# TASK APIs
# =====================================================

@api_view(['GET', 'POST'])
# @permission_classes([IsAuthenticated])
def task_list(request):

    if request.method == 'GET':

        tasks = Task.objects.filter(
            user=request.user
        ).order_by('-created_at')

        data = []

        for task in tasks:
            data.append({
                'id': task.id,
                'title': task.title,
                'description': task.description,
                'is_completed': task.is_completed,
                'created_at': task.created_at,
                'completed_at': task.completed_at,
            })

        return Response(data)

    if request.method == 'POST':

        task = Task.objects.create(
            user=request.user,
            title=request.data.get('title'),
            description=request.data.get('description', '')
        )

        return Response({
            'message': 'Task created successfully!',
            'id': task.id,
            'title': task.title
        }, status=201)


@api_view(['PUT'])
# @permission_classes([IsAuthenticated])
def complete_task(request, task_id):

    task = get_object_or_404(
        Task,
        id=task_id,
        user=request.user
    )

    task.is_completed = True
    task.completed_at = timezone.now()
    task.save()

    return Response({
        'message': 'Task completed successfully!',
        'title': task.title,
        'is_completed': task.is_completed,
        'completed_at': task.completed_at
    })


@api_view(['DELETE'])
# @permission_classes([IsAuthenticated])
def delete_task(request, task_id):

    task = get_object_or_404(
        Task,
        id=task_id,
        user=request.user
    )

    task.delete()

    return Response({
        'message': 'Task deleted successfully!'
    })


# =====================================================
# NOTE APIs
# =====================================================

@api_view(['GET', 'POST'])
# @permission_classes([IsAuthenticated])
def note_list(request):

    if request.method == 'GET':

        notes = Note.objects.filter(
            user=request.user
        ).order_by('-created_at')

        data = []

        for note in notes:
            data.append({
                'id': note.id,
                'title': note.title,
                'content': note.content,
                'created_at': note.created_at
            })

        return Response(data)

    if request.method == 'POST':

        note = Note.objects.create(
            user=request.user,
            title=request.data.get('title'),
            content=request.data.get('content')
        )

        return Response({
            'message': 'Note saved successfully!',
            'id': note.id,
            'title': note.title
        }, status=201)


# =====================================================
# REMINDER APIs
# =====================================================

@api_view(['GET', 'POST'])
# @permission_classes([IsAuthenticated])
def reminder_list(request):

    if request.method == 'GET':

        reminders = Reminder.objects.filter(
            user=request.user
        ).order_by('reminder_time')

        data = []

        for reminder in reminders:
            data.append({
                'id': reminder.id,
                'title': reminder.title,
                'description': reminder.description,
                'reminder_time': reminder.reminder_time,
                'is_completed': reminder.is_completed
            })

        return Response(data)

    if request.method == 'POST':

        reminder = Reminder.objects.create(
            user=request.user,
            title=request.data.get('title'),
            description=request.data.get('description', ''),
            reminder_time=request.data.get('reminder_time')
        )

        return Response({
            'message': 'Reminder created successfully!',
            'id': reminder.id,
            'title': reminder.title
        }, status=201)


# =====================================================
# CHAT APIs
# =====================================================

@api_view(['GET', 'POST', 'DELETE'])
# @permission_classes([IsAuthenticated])
def chat_list(request):

    # GET CHAT HISTORY
    if request.method == 'GET':

        messages = ChatMessage.objects.filter(
            user=request.user
        ).order_by('created_at')

        data = []

        for message in messages:
            data.append({
                'id': message.id,
                'user_message': message.user_message,
                'ai_response': message.ai_response,
                'created_at': message.created_at
            })

        return Response(data)

    # DELETE ONLY CURRENT USER CHAT
    if request.method == 'DELETE':

        ChatMessage.objects.filter(
            user=request.user
        ).delete()

        return Response({
            'message': 'Your chat history cleared successfully!'
        })

    # GENERATE AI RESPONSE
    if request.method == 'POST':

        user_message = request.data.get('user_message', '')
        user_message = user_message.strip() if user_message else ''

        uploaded_files = request.FILES.getlist('files')

        if not user_message and not uploaded_files:
            return Response({
                'error': 'Please enter a message or upload a file.'
            }, status=400)

        if len(uploaded_files) > 5:
            return Response({
                'error': 'Maximum 5 files allowed.'
            }, status=400)

        try:

            # CURRENT USER CHAT HISTORY ONLY
            previous_messages = list(
                ChatMessage.objects.filter(
                    user=request.user
                ).order_by('-created_at')[:12]
            )

            previous_messages.reverse()

            gemini_contents = []

            for old_message in previous_messages:

                if old_message.user_message:
                    gemini_contents.append(
                        types.Content(
                            role='user',
                            parts=[
                                types.Part(text=old_message.user_message)
                            ]
                        )
                    )

                if old_message.ai_response:
                    gemini_contents.append(
                        types.Content(
                            role='model',
                            parts=[
                                types.Part(text=old_message.ai_response)
                            ]
                        )
                    )

            # CURRENT MESSAGE
            current_parts = []

            if user_message:
                current_parts.append(
                    types.Part(text=user_message)
                )
            else:
                current_parts.append(
                    types.Part(
                        text='Please analyze the uploaded files and explain their contents.'
                    )
                )

            allowed_extensions = [
                '.jpg', '.jpeg', '.png', '.webp',
                '.pdf', '.docx', '.xlsx', '.csv'
            ]

            mime_types = {
                '.jpg': 'image/jpeg',
                '.jpeg': 'image/jpeg',
                '.png': 'image/png',
                '.webp': 'image/webp'
            }

            file_names = []

            # PROCESS FILES
            for uploaded_file in uploaded_files:

                filename = uploaded_file.name
                extension = os.path.splitext(filename)[1].lower()

                if extension not in allowed_extensions:
                    return Response({
                        'error': f'Unsupported file: {filename}'
                    }, status=400)

                if uploaded_file.size > 10 * 1024 * 1024:
                    return Response({
                        'error': f'{filename} exceeds the 10 MB limit.'
                    }, status=400)

                file_names.append(filename)

                file_data = uploaded_file.read()

                if extension in ['.jpg', '.jpeg', '.png', '.webp']:

                    current_parts.append(
                        types.Part.from_bytes(
                            data=file_data,
                            mime_type=mime_types[extension]
                        )
                    )

                elif extension == '.pdf':

                    current_parts.append(
                        types.Part.from_bytes(
                            data=file_data,
                            mime_type='application/pdf'
                        )
                    )

                elif extension == '.docx':

                    document = Document(BytesIO(file_data))

                    document_text = '\n'.join([
                        p.text for p in document.paragraphs
                        if p.text.strip()
                    ])

                    current_parts.append(
                        types.Part(
                            text=f'Word document: {filename}\n{document_text[:50000]}'
                        )
                    )

                elif extension == '.xlsx':

                    workbook = load_workbook(
                        BytesIO(file_data),
                        read_only=True,
                        data_only=True
                    )

                    excel_text = []

                    for sheet in workbook.worksheets:

                        excel_text.append(f'\nSheet: {sheet.title}')

                        for row in sheet.iter_rows(values_only=True):

                            row_values = [
                                str(value) if value is not None else ''
                                for value in row
                            ]

                            excel_text.append(' | '.join(row_values))

                    workbook.close()

                    current_parts.append(
                        types.Part(
                            text=(
                                f'Excel document: {filename}\n'
                                + '\n'.join(excel_text)[:50000]
                            )
                        )
                    )

                elif extension == '.csv':

                    csv_text = file_data.decode(
                        'utf-8-sig',
                        errors='replace'
                    )

                    rows = list(csv.reader(csv_text.splitlines()))

                    csv_content = '\n'.join([
                        ' | '.join(row) for row in rows
                    ])

                    current_parts.append(
                        types.Part(
                            text=f'CSV document: {filename}\n{csv_content[:50000]}'
                        )
                    )

            # INTERNET SEARCH
            search_keywords = [
                'search', 'latest', 'today', 'current',
                'news', 'movie', 'watch', 'streaming',
                'website', 'link', 'price', 'jobs',
                'release', 'available', 'internet'
            ]

            should_search = (
                user_message and
                any(
                    keyword in user_message.lower()
                    for keyword in search_keywords
                )
            )

            if should_search:

                try:

                    tavily = TavilyClient(
                        api_key=settings.TAVILY_API_KEY
                    )

                    search_response = tavily.search(
                        query=user_message,
                        search_depth="basic",
                        max_results=5
                    )

                    search_results = search_response.get('results', [])

                    if search_results:

                        web_context = "\n\nINTERNET SEARCH RESULTS:\n"

                        for result in search_results:

                            web_context += f"""
Title: {result.get('title', '')}
URL: {result.get('url', '')}
Information: {result.get('content', '')}
-------------------------
"""

                        current_parts.append(
                            types.Part(
                                text=(
                                    "Use these internet search results "
                                    "to answer the user's question.\n"
                                    + web_context
                                )
                            )
                        )

                except Exception as search_error:
                    print('TAVILY SEARCH ERROR:', str(search_error))

            gemini_contents.append(
                types.Content(
                    role='user',
                    parts=current_parts
                )
            )

            # AI INSTRUCTIONS
            system_instruction = """
You are a personal AI Daily Life Assistant.

Help users with:
1. Daily tasks and productivity.
2. Python, Django and React.
3. Job applications and interviews.
4. English learning.
5. Document analysis.
6. Daily planning.
7. Internet search results when provided.

Rules:
- Give accurate answers.
- Use simple English.
- Explain difficult topics step by step.
- Do not invent information.
- Use previous conversation when relevant.
- Be friendly and helpful.
"""

            # GEMINI CONNECTION
            client = genai.Client(
                api_key=settings.GEMINI_API_KEY,
                http_options=types.HttpOptions(timeout=60000)
            )

            response = client.models.generate_content(
                model="gemini-3.1-flash-lite",
                contents=gemini_contents,
                config=types.GenerateContentConfig(
                    system_instruction=system_instruction
                )
            )

            ai_response = response.text

            if not ai_response:
                return Response({
                    'error': 'AI returned an empty response.'
                }, status=502)

            # SAVE CHAT WITH CURRENT USER
            saved_user_message = user_message

            if file_names:

                attachment_text = ', '.join(file_names)

                if saved_user_message:
                    saved_user_message += '\n\n'

                saved_user_message += (
                    f'[Attached files: {attachment_text}]'
                )

            message = ChatMessage.objects.create(
                user=request.user,
                user_message=saved_user_message,
                ai_response=ai_response
            )

            return Response({
                'message': 'AI response generated successfully!',
                'id': message.id,
                'user_message': message.user_message,
                'ai_response': message.ai_response,
                'created_at': message.created_at
            }, status=201)

        except Exception as e:

            import traceback

            print('GEMINI API ERROR:', str(e))
            traceback.print_exc()

            return Response({
                'error': 'AI service is temporarily unavailable.'
            }, status=503)


# =====================================================
# AI TASK SUGGESTIONS
# =====================================================

@api_view(['POST'])
@permission_classes([IsAuthenticated])
def task_suggestions(request):

    user_goal = request.data.get('goal')

    if not user_goal:
        return Response({
            'error': 'Please enter your goal'
        }, status=400)

    try:

        client = genai.Client(
            api_key=settings.GEMINI_API_KEY
        )

        response = client.models.generate_content(
            model="gemini-3.6-flash",
            contents=f"""
            Create a simple daily task plan for this goal:
            {user_goal}

            Give clear steps in simple English.
            """
        )

        return Response({
            'goal': user_goal,
            'suggestions': response.text
        })

    except Exception:
        return Response({
            'error': 'AI service unavailable.'
        }, status=500)


# =====================================================
# DAILY ROUTINE
# =====================================================

@api_view(['POST'])
@permission_classes([IsAuthenticated])
def daily_routine(request):

    user_goal = request.data.get('goal')

    if not user_goal:
        return Response({
            'error': 'Please enter your daily routine goal'
        }, status=400)

    try:

        client = genai.Client(
            api_key=settings.GEMINI_API_KEY
        )

        response = client.models.generate_content(
            model="gemini-3.6-flash",
            contents=f"""
            Create a practical daily timetable for this goal:
            {user_goal}

            Include time slots, activities and breaks.
            Use simple English.
            """
        )

        routine = DailyRoutine.objects.create(
            user=request.user,
            user_goal=user_goal,
            routine_plan=response.text
        )

        return Response({
            'message': 'Daily routine created successfully!',
            'id': routine.id,
            'goal': routine.user_goal,
            'routine': routine.routine_plan
        }, status=201)

    except Exception:
        return Response({
            'error': 'AI service unavailable.'
        }, status=500)


# =====================================================
# SUMMARIZE NOTE
# =====================================================

@api_view(['POST'])
# @permission_classes([IsAuthenticated])
def summarize_note(request):

    note_content = request.data.get('content')

    if not note_content:
        return Response({
            'error': 'Please enter note content'
        }, status=400)

    try:

        client = genai.Client(
            api_key=settings.GEMINI_API_KEY
        )

        response = client.models.generate_content(
            model="gemini-3.6-flash",
            contents=f"""
            Summarize these notes in simple English.

            Give:
            1. Short summary
            2. Important points
            3. Action items

            Notes:
            {note_content}
            """
        )

        return Response({
            'summary': response.text
        })

    except Exception:
        return Response({
            'error': 'AI service unavailable.'
        }, status=500)


# =====================================================
# ENGLISH ASSISTANT
# =====================================================

@api_view(['POST'])
# @permission_classes([IsAuthenticated])
def english_assistant(request):

    user_text = request.data.get('text')

    if not user_text:
        return Response({
            'error': 'Please enter an English sentence'
        }, status=400)

    try:

        client = genai.Client(
            api_key=settings.GEMINI_API_KEY
        )

        response = client.models.generate_content(
            model="gemini-3.6-flash",
            contents=f"""
            Help the user improve their English.

            For this sentence: {user_text}

            Give:
            1. Correct sentence
            2. Simple grammar explanation
            3. Hindi meaning written in English letters
            4. One similar practice sentence

            Use simple English.
            """
        )

        return Response({
            'original_text': user_text,
            'learning_result': response.text
        })

    except Exception:
        return Response({
            'error': 'AI service unavailable.'
        }, status=500)


# =====================================================
# TASK VIEWSET
# =====================================================

class TaskViewSet(viewsets.ModelViewSet):

    serializer_class = TaskSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):

        return Task.objects.filter(
            user=self.request.user
        ).order_by('-created_at')

    def perform_create(self, serializer):

        serializer.save(user=self.request.user)


# =====================================================
# NOTE VIEWSET
# =====================================================

class NoteViewSet(viewsets.ModelViewSet):

    serializer_class = NoteSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):

        return Note.objects.filter(
            user=self.request.user
        ).order_by('-created_at')

    def perform_create(self, serializer):

        serializer.save(user=self.request.user)


# =====================================================
# REMINDER VIEWSET
# =====================================================

class ReminderViewSet(viewsets.ModelViewSet):

    serializer_class = ReminderSerializer
    permission_classes = [IsAuthenticated]

    filter_backends = [
        filters.SearchFilter,
        filters.OrderingFilter
    ]

    search_fields = [
        "title",
        "description",
        "category",
        "priority"
    ]

    ordering_fields = [
        "reminder_time",
        "created_at",
        "priority",
        "title"
    ]

    def get_queryset(self):

        queryset = Reminder.objects.filter(
            user=self.request.user
        )

        category = self.request.query_params.get("category")

        if category:
            queryset = queryset.filter(category__iexact=category)

        priority = self.request.query_params.get("priority")

        if priority:
            queryset = queryset.filter(priority__iexact=priority)

        status = self.request.query_params.get("status")

        if status == "completed":
            queryset = queryset.filter(is_completed=True)

        elif status == "pending":
            queryset = queryset.filter(
                is_completed=False,
                is_active=True
            )

        elif status == "overdue":
            queryset = queryset.filter(
                is_completed=False,
                is_active=True,
                reminder_time__lt=timezone.now()
            )

        elif status == "upcoming":
            queryset = queryset.filter(
                is_completed=False,
                is_active=True,
                reminder_time__gte=timezone.now()
            )

        return queryset.order_by("reminder_time")

    def perform_create(self, serializer):

        serializer.save(user=self.request.user)

    def perform_update(self, serializer):

        instance = serializer.save()

        if instance.is_completed and not instance.completed_at:

            instance.completed_at = timezone.now()

            instance.save(update_fields=["completed_at"])

        elif not instance.is_completed and instance.completed_at:

            instance.completed_at = None

            instance.save(update_fields=["completed_at"])

    @action(detail=False, methods=["get"])
    def statistics(self, request):

        reminders = self.get_queryset()

        now = timezone.now()

        data = {
            "total": reminders.count(),

            "completed": reminders.filter(
                is_completed=True
            ).count(),

            "pending": reminders.filter(
                is_completed=False,
                is_active=True,
                reminder_time__gte=now
            ).count(),

            "overdue": reminders.filter(
                is_completed=False,
                is_active=True,
                reminder_time__lt=now
            ).count(),

            "inactive": reminders.filter(
                is_active=False
            ).count(),

            "high_priority": reminders.filter(
                priority="High",
                is_completed=False
            ).count()
        }

        return Response(data)

    @action(detail=True, methods=["post"])
    def complete(self, request, pk=None):

        reminder = self.get_object()

        if reminder.is_completed:

            return Response({
                "message": "This reminder is already completed."
            })

        now = timezone.now()

        reminder.is_completed = True
        reminder.completed_at = now
        reminder.save()

        next_time = None

        if reminder.repeat == "Daily":

            next_time = reminder.reminder_time + timezone.timedelta(days=1)

        elif reminder.repeat == "Weekly":

            next_time = reminder.reminder_time + timezone.timedelta(days=7)

        elif reminder.repeat == "Monthly":

            year = reminder.reminder_time.year
            month = reminder.reminder_time.month + 1

            if month > 12:
                month = 1
                year += 1

            day = min(
                reminder.reminder_time.day,
                calendar.monthrange(year, month)[1]
            )

            next_time = reminder.reminder_time.replace(
                year=year,
                month=month,
                day=day
            )

        if next_time:

            Reminder.objects.create(
                user=request.user,
                title=reminder.title,
                description=reminder.description,
                reminder_time=next_time,
                category=reminder.category,
                priority=reminder.priority,
                repeat=reminder.repeat,
                is_active=True
            )

        return Response({
            "message": "Reminder completed successfully!",
            "next_reminder_created": bool(next_time),
            "reminder": self.get_serializer(reminder).data
        })

    @action(detail=True, methods=["post"])
    def undo(self, request, pk=None):

        reminder = self.get_object()

        reminder.is_completed = False
        reminder.completed_at = None
        reminder.save()

        return Response({
            "message": "Reminder marked as pending!",
            "reminder": self.get_serializer(reminder).data
        })


# =====================================================
# CHAT MESSAGE VIEWSET
# =====================================================

class ChatMessageViewSet(viewsets.ModelViewSet):

    serializer_class = ChatMessageSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):

        return ChatMessage.objects.filter(
            user=self.request.user
        ).order_by('-created_at')

    def perform_create(self, serializer):

        serializer.save(user=self.request.user)


# =====================================================
# DAILY ROUTINE VIEWSET
# =====================================================

class DailyRoutineViewSet(viewsets.ModelViewSet):

    serializer_class = DailyRoutineSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):

        return DailyRoutine.objects.filter(
            user=self.request.user
        ).order_by('-created_at')

    def perform_create(self, serializer):

        serializer.save(user=self.request.user)


# =====================================================
# HABIT VIEWSET
# =====================================================

class HabitViewSet(viewsets.ModelViewSet):

    serializer_class = HabitSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):

        return Habit.objects.filter(
            user=self.request.user
        ).order_by('-created_at')

    def perform_create(self, serializer):

        serializer.save(user=self.request.user)


# =====================================================
# HABIT COMPLETION VIEWSET
# =====================================================

class HabitCompletionViewSet(viewsets.ModelViewSet):

    serializer_class = HabitCompletionSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):

        return HabitCompletion.objects.filter(
            habit__user=self.request.user
        ).select_related('habit')

    def perform_create(self, serializer):

        habit = serializer.validated_data.get('habit')

        if habit.user_id != self.request.user.id:

            from rest_framework.exceptions import PermissionDenied

            raise PermissionDenied(
                "You cannot add completion to another user's habit."
            )

        serializer.save()

# =====================================================
# JOURNAL VIEWSET
# =====================================================

class JournalViewSet(viewsets.ModelViewSet):

    serializer_class = JournalSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return Journal.objects.filter(
            user=self.request.user
        ).order_by('-journal_date', '-created_at')

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)  




# =====================================================
# AI INTERVIEW COACH
# =====================================================

@api_view(['POST'])
@permission_classes([IsAuthenticated])
def english_interview_evaluate(request):

    answer = request.data.get('answer', '').strip()
    question = request.data.get('question', '').strip()
    interview_type = request.data.get('interview_type', 'General')

    if not question:
        return Response({
            'error': 'Interview question is required.'
        }, status=400)

    if not answer:
        return Response({
            'error': 'Please speak or enter your answer.'
        }, status=400)

    try:

        client = genai.Client(
            api_key=settings.GEMINI_API_KEY
        )

        prompt = f"""
You are a professional English communication coach
and software developer interview evaluator.

Evaluate the candidate's interview answer.

INTERVIEW TYPE:
{interview_type}

INTERVIEW QUESTION:
{question}

CANDIDATE ANSWER:
{answer}

Evaluate honestly and fairly.

Return the result in valid JSON only.

Use this exact structure:

{{
    "overall_score": 75,
    "grammar_score": 80,
    "communication_score": 70,
    "vocabulary_score": 75,
    "answer_quality_score": 80,
    "grammar_mistakes": [
        {{
            "original": "I am go to office",
            "corrected": "I am going to the office",
            "explanation": "Use going after am."
        }}
    ],
    "corrected_answer": "Correct the candidate's answer.",
    "improved_answer": "Write a professional interview answer.",
    "strengths": [
        "You explained your point clearly."
    ],
    "improvements": [
        "Use more complete sentences."
    ],
    "coach_feedback": "Give simple and helpful feedback.",
    "next_question": "Ask one relevant follow-up interview question."
}}

IMPORTANT:
- All scores must be between 0 and 100.
- Do not give high scores without justification.
- Evaluate grammar, clarity, vocabulary and relevance.
- Do not judge pronunciation because only a text transcript is provided.
- Use simple English.
- If the answer is too short, explain how to improve it.
- Return valid JSON without Markdown.
"""

        response = client.models.generate_content(
            model="gemini-3.1-flash-lite",
            contents=prompt,
            config=types.GenerateContentConfig(
                response_mime_type="application/json",
                temperature=0.3
            )
        )

        import json

        result = json.loads(response.text)

        return Response({
            'message': 'Interview answer evaluated successfully!',
            'question': question,
            'answer': answer,
            'evaluation': result
        })

    except json.JSONDecodeError:

        return Response({
            'error': 'AI returned an invalid evaluation. Please try again.'
        }, status=502)

    except Exception as e:

        import traceback
        print('INTERVIEW EVALUATION ERROR:', str(e))
        traceback.print_exc()

        return Response({
            'error': 'Interview evaluation service is temporarily unavailable.'
        }, status=503)



# =====================================================
# AI SPEAKING COACH - AUDIO ANALYSIS
# =====================================================

@api_view(['POST'])
@permission_classes([IsAuthenticated])
def english_speaking_analyze(request):

    audio = request.FILES.get('audio')
    question = request.data.get('question', 'Speak about yourself.')

    if not audio:
        return Response({
            'error': 'Please upload your voice recording.'
        }, status=400)

    if audio.size > 15 * 1024 * 1024:
        return Response({
            'error': 'Audio file must be smaller than 15 MB.'
        }, status=400)

    allowed_types = [
        'audio/webm',
        'audio/ogg',
        'audio/wav',
        'audio/mp4',
        'audio/mpeg'
    ]

    mime_type = audio.content_type

    if mime_type not in allowed_types:
        return Response({
            'error': 'Unsupported audio format.'
        }, status=400)

    try:

        client = genai.Client(
            api_key=settings.GEMINI_API_KEY
        )

        audio_data = audio.read()

        prompt = """
You are a professional English speaking coach.

Listen carefully to the candidate's actual voice recording.

Analyse:
1. Spoken English and grammar.
2. Pronunciation, where clearly assessable.
3. Speaking speed.
4. Pauses and fluency.
5. Clarity of speech.

Return valid JSON only, using this structure:

{
    "overall_score": 75,
    "pronunciation_score": 70,
    "fluency_score": 75,
    "grammar_score": 80,
    "communication_score": 75,
    "transcript": "What the candidate said",
    "speaking_speed": "Moderate",
    "pause_feedback": "Some unnecessary pauses.",
    "pronunciation_feedback": "Explain pronunciation improvements.",
    "strengths": [
        "Your speech is understandable."
    ],
    "improvements": [
        "Practise difficult English words."
    ],
    "corrected_answer": "Correct version of the spoken answer.",
    "coach_feedback": "Give friendly and simple feedback."
}

All scores must be between 0 and 100.
Do not invent speech or mistakes.
If audio quality is poor, explain that reliable analysis is not possible.
Use simple English.
Return JSON without Markdown.
"""

        response = client.models.generate_content(
            model="gemini-3.1-flash-lite",
            contents=[
                types.Part.from_bytes(
                    data=audio_data,
                    mime_type=mime_type
                ),
                prompt + "\nInterview question: " + question
            ],
            config=types.GenerateContentConfig(
                response_mime_type="application/json",
                temperature=0.2
            )
        )

        import json

        result = json.loads(response.text)

        return Response({
            'message': 'Voice analysis completed!',
            'analysis': result
        })

    except Exception as e:

        import traceback
        print('VOICE ANALYSIS ERROR:', str(e))
        traceback.print_exc()

        return Response({
            'error': 'Voice analysis failed. Please try another recording.'
        }, status=503)