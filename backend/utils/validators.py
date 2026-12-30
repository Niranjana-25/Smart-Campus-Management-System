import re
from datetime import date, datetime, time


EMAIL_PATTERN = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")


def valid_email(value):
    return isinstance(value, str) and bool(EMAIL_PATTERN.fullmatch(value.strip()))


def parse_date(value):
    if not value:
        raise ValueError("Booking date is required")
    parsed = datetime.strptime(value, "%Y-%m-%d").date()
    if parsed < date.today():
        raise ValueError("Booking date cannot be in the past")
    return parsed


def parse_time(value):
    if not value:
        raise ValueError("Start and end times are required")
    return datetime.strptime(value, "%H:%M").time()


def validate_time_range(start_value, end_value):
    start = parse_time(start_value)
    end = parse_time(end_value)
    if start >= end:
        raise ValueError("Start time must be earlier than end time")
    return start, end


def positive_integer(value):
    try:
        number = int(value)
        return number if number > 0 else None
    except (TypeError, ValueError):
        return None
