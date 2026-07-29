<?php

namespace App\Enums;

enum OtpPurpose: string
{
    case Login = 'login';
    case Register = 'register';
    case ChangePhone = 'change_phone';
    case AdminPasswordReset = 'admin_password_reset';
}
