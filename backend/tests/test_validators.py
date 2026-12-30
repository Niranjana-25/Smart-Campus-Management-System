import unittest
from datetime import date, timedelta

from utils.validators import parse_date, valid_email, validate_time_range


class ValidatorTests(unittest.TestCase):
    def test_valid_email(self):
        self.assertTrue(valid_email("student@example.com"))
        self.assertFalse(valid_email("invalid-email"))

    def test_booking_date_cannot_be_in_past(self):
        past = (date.today() - timedelta(days=1)).isoformat()
        with self.assertRaises(ValueError):
            parse_date(past)

    def test_time_range_must_be_valid(self):
        with self.assertRaises(ValueError):
            validate_time_range("12:00", "10:00")


if __name__ == "__main__":
    unittest.main()
