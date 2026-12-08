from django.urls import path
from . import views

urlpatterns = [
    # Authentication
    path("register/", views.register_user, name="register"),
    path("login/", views.login_user, name="login"),

    # User Profile
    path("profile/", views.user_profile, name="user_profile"),
    path("update-profile/", views.update_profile, name="update_profile"),
    path("change-password/", views.change_password, name="change_password"),
]