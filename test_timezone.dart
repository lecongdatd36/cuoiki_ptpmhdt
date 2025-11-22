import 'dart:convert';
import 'dart:io';

void main() {
  // Test timezone date parsing logic

  // Simulate the date parsing logic from workout_schedule_screen.dart
  DateTime _selectedDate = DateTime(2024, 11, 23); // November 23rd

  print('Selected date: $_selectedDate');
  print('Selected date (local): ${_selectedDate.toLocal()}');
  print('Selected date (UTC): ${_selectedDate.toUtc()}');

  // Create date range for the selected date (from start to end of day)
  final selectedDateStart = DateTime(
    _selectedDate.year,
    _selectedDate.month,
    _selectedDate.day,
  );
  final selectedDateEnd = selectedDateStart.add(const Duration(days: 1));

  print('Date range: $selectedDateStart to $selectedDateEnd');

  // Test with different date formats that might come from API
  final testDates = [
    '2024-11-23T10:30:00.000Z', // ISO format with timezone
    '2024-11-23T02:30:00.000Z', // ISO format early morning UTC
    '2024-11-23', // Simple date format
    '2024-11-22T22:00:00.000Z', // Previous day in UTC but same day in local time
  ];

  for (final testDate in testDates) {
    print('\nTesting date: $testDate');

    // Parse the schedule date (same logic as in the app)
    DateTime scheduleDateTime;
    try {
      if (testDate.contains('T')) {
        // Parse ISO datetime string
        scheduleDateTime = DateTime.parse(testDate);
        print('Parsed as ISO: $scheduleDateTime');
        print('Local time: ${scheduleDateTime.toLocal()}');
      } else {
        // Parse simple date string
        scheduleDateTime = DateTime.parse('${testDate}T00:00:00.000Z');
        print('Parsed as simple date: $scheduleDateTime');
      }
    } catch (e) {
      print('Error parsing date $testDate: $e');
      continue;
    }

    // Check if schedule date falls within the selected date range
    final matches =
        scheduleDateTime.isAfter(
          selectedDateStart.subtract(const Duration(seconds: 1)),
        ) &&
        scheduleDateTime.isBefore(selectedDateEnd);

    print('Matches selected date (Nov 23)? $matches');
  }

  // Test timezone offset
  final now = DateTime.now();
  print('\nCurrent timezone info:');
  print('Local time: $now');
  print('UTC time: ${now.toUtc()}');
  print('Timezone: ${DateTime.now().timeZoneName}');
  print('Timezone offset: ${DateTime.now().timeZoneOffset}');
}
