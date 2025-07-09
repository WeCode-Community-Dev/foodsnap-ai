<?php

namespace App\Enums;

enum DetectionType: string
{
    case User = 'User';
    case AI = 'AI';

    public static function toArray(): array
    {
        return [
            self::User->value,
            self::AI->value,
        ];
    }
}
