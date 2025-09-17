import React from 'react';
import type { Employee, ShiftData } from '../types';

// --- Helper Functions ---
const getShiftPeriod = (year: number, month: number): Date[] => {
    const dates: Date[] = [];
    const startDate = new Date(year, month, 16);
    const endDate = new Date(year, month + 1, 15);
  
    let currentDate = new Date(startDate);
  
    while (currentDate <= endDate) {
      dates.push(new Date(currentDate));
      currentDate.setDate(currentDate.getDate() + 1);
    }
    return dates;
};

const getJapaneseDay = (date: Date): string => {
  const days = ['日', '月', '火', '水', '木', '金', '土'];
  return days[date.getDay()];
};

// --- Color scale for headcount ---
const headcountColors = [
  'bg-gray-50', // 0
  'bg-teal-100', // 1
  'bg-teal-300', // 2
  'bg-teal-500 text-white', // 3
  'bg-teal-700 text-white', // 4+
];

const getColorForCount = (count: number) => {
  if (count === 0) return headcountColors[0];
  if (count >= 4) return headcountColors[4];
  return headcountColors[count];
};

interface TimelineViewProps {
  employees: Employee[];
  shiftData: ShiftData;
  year: number;
  month: number;
}

export const TimelineView: React.FC<TimelineViewProps> = ({ employees, shiftData, year, month }) => {
  const daysOfShiftPeriod = getShiftPeriod(year, month);
  const hours = Array.from({ length: 12 }, (_, i) => 10 + i); // 10:00 to 21:00

  // Calculate headcount for each hour of each day
  const timelineData: { [day: number]: { [hour: number]: number } } = {};
  daysOfShiftPeriod.forEach(day => {
    const dayKey = day.getDate();
    timelineData[dayKey] = {};
    hours.forEach(hour => {
      timelineData[dayKey][hour] = 0;
    });
  });

  employees.forEach(employee => {
    if (employee.isPartTime) return; // Skip part-timers as per requirement

    daysOfShiftPeriod.forEach(day => {
      const dayKey = day.getDate();
      const shift = shiftData[employee.employeeId]?.[dayKey];
      
      // '早' shift is from 10:00 to 19:00
      if (shift === '早') {
        for (let h = 10; h < 19; h++) {
          if (timelineData[dayKey]) {
            timelineData[dayKey][h]++;
          }
        }
      } 
      // '遅' shift is from 12:00 to 21:00
      else if (shift === '遅') {
        for (let h = 12; h < 21; h++) {
          if (timelineData[dayKey]) {
            timelineData[dayKey][h]++;
          }
        }
      }
    });
  });
  
  const hasEmployees = employees.some(e => !e.isPartTime);

  return (
    <div className="bg-white p-6 rounded-xl shadow-lg overflow-x-auto">
      <h3 className="text-xl font-bold text-gray-800 mb-4">人員タイムライン (従業員)</h3>
      {hasEmployees ? (
        <table className="min-w-full border-collapse">
          <thead>
            <tr className="bg-gray-100">
              <th className="sticky left-0 bg-gray-100 p-2 text-sm font-semibold text-gray-600 border-b-2 border-gray-300 z-10">時間</th>
              {daysOfShiftPeriod.map(day => {
                const dayStr = getJapaneseDay(day);
                const isWeekend = dayStr === '土' || dayStr === '日';
                return (
                  <th key={day.toISOString()} className={`p-2 text-sm font-semibold border-b border-gray-300 text-center ${isWeekend ? 'text-red-500' : 'text-gray-600'}`}>
                    <div>{day.getDate()}</div>
                    <div>({dayStr})</div>
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {hours.map(hour => (
              <tr key={hour} className={hour % 2 === 0 ? 'bg-white' : 'bg-gray-50/50'}>
                <td className="sticky left-0 p-2 text-xs font-medium text-gray-600 border-b border-gray-200 z-10 whitespace-nowrap" style={{ backgroundColor: hour % 2 === 0 ? '#fff' : '#fcfcfd' }}>
                  {`${hour}:00`}
                </td>
                {daysOfShiftPeriod.map(day => {
                  const count = timelineData[day.getDate()]?.[hour] || 0;
                  return (
                    <td key={day.toISOString()} className={`p-2 text-sm border-b border-gray-200 text-center font-bold transition-colors ${getColorForCount(count)}`}>
                      {count > 0 ? count : ''}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
       ) : (
         <div className="flex items-center justify-center h-48 bg-gray-50 rounded-lg">
          <p className="text-gray-500">タイムラインを表示する従業員がいません。</p>
        </div>
       )}
    </div>
  );
};
