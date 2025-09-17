import React, { useState } from 'react';
import type { Employee, ShiftData, DayEvent } from './types';
import { ControlPanel } from './components/ControlPanel';
import { ShiftTable } from './components/ShiftTable';
import { TimelineView } from './components/TimelineView';
import { generateShifts } from './services/geminiService';

const initialEmployees: Employee[] = [
    { id: '1', name: '中村 寛人', employeeId: '18863', isPartTime: false },
    { id: '2', name: '関谷 英樹', employeeId: '708419', isPartTime: false },
    { id: '3', name: '玉木 駿汰', employeeId: '462331', isPartTime: true },
    { id: '4', name: '池田 恭弥', employeeId: '462592', isPartTime: true },
    { id: '5', name: '石割 優理', employeeId: '462597', isPartTime: true },
    { id: '6', name: '黒岩 來人', employeeId: '462598', isPartTime: true },
    { id: '7', name: '中島 丈太郎', employeeId: '462599', isPartTime: true },
    { id: '8', name: '浅井 一紘', employeeId: '462566', isPartTime: true },
    { id: '9', name: '土谷 隼', employeeId: '462601', isPartTime: true },
    { id: '10', name: '町田 悠太', employeeId: '462665', isPartTime: true },
    { id: '11', name: '山岸 本宗', employeeId: '462638', isPartTime: true },
    { id: '12', name: '清水 菜沙', employeeId: '462639', isPartTime: true },
    { id: '13', name: '倉島 恵梨華', employeeId: '462614', isPartTime: true },
    { id: '14', name: '町田 栞', employeeId: '462602', isPartTime: true },
    { id: '15', name: '永田 昭一', employeeId: '462603', isPartTime: true },
];

function App() {
  const [employees, setEmployees] = useState<Employee[]>(initialEmployees);
  const [shiftData, setShiftData] = useState<ShiftData>({});
  const [dayEvents, setDayEvents] = useState<DayEvent>({});
  const [currentDate, setCurrentDate] = useState(new Date());
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleUpdateShift = (employeeId: string, day: number, shift: string) => {
    setShiftData(prev => {
        const newEmployeeShifts = { ...(prev[employeeId] || {}) };
        if (shift) {
            newEmployeeShifts[day] = shift;
        } else {
            delete newEmployeeShifts[day];
        }
        return {
            ...prev,
            [employeeId]: newEmployeeShifts,
        };
    });
  };

  const handleUpdateDayEvent = (dateKey: string, events: string[]) => {
    setDayEvents(prev => {
        const newEvents = { ...prev };
        if (events.length > 0) {
            newEvents[dateKey] = events;
        } else {
            delete newEvents[dateKey];
        }
        return newEvents;
    });
  };
  
  const handleBulkUpdateShifts = (employeeId: string, shift: '早' | '遅') => {
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();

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
    
    const daysOfShiftPeriod = getShiftPeriod(year, month);
    const leaveTypes = ['休', '有給', '希'];

    setShiftData(prev => {
        const newEmployeeShifts = { ...(prev[employeeId] || {}) };
        for (const date of daysOfShiftPeriod) {
            const day = date.getDate();
            const existingShift = newEmployeeShifts[day];
            if (!leaveTypes.includes(existingShift)) {
                newEmployeeShifts[day] = shift;
            }
        }
        return {
            ...prev,
            [employeeId]: newEmployeeShifts,
        };
    });
  };

  const handleBulkFillHolidays = (employeeId: string) => {
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();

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
    
    const daysOfShiftPeriod = getShiftPeriod(year, month);

    setShiftData(prev => {
        const newEmployeeShifts = { ...(prev[employeeId] || {}) };
        for (const date of daysOfShiftPeriod) {
            const day = date.getDate();
            const existingShift = newEmployeeShifts[day];
            if (!existingShift) {
                newEmployeeShifts[day] = '休';
            }
        }
        return {
            ...prev,
            [employeeId]: newEmployeeShifts,
        };
    });
  };


  const handleGenerateShifts = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const year = currentDate.getFullYear();
      const month = currentDate.getMonth();
      const newShiftData = await generateShifts(employees, year, month, shiftData);
      setShiftData(newShiftData);
    } catch (err) {
      if (err instanceof Error) {
        setError(err.message);
      } else {
        setError('An unknown error occurred.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50" style={{ fontFamily: "'Noto Sans JP', sans-serif" }}>
      <header className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto py-4 px-4 sm:px-6 lg:px-8">
          <h1 className="text-3xl font-bold text-gray-900">
            AI シフトスケジューラ
          </h1>
        </div>
      </header>
      <main className="p-4 sm:p-6 lg:p-8">
        <div className="flex flex-col lg:flex-row gap-8">
          <ControlPanel
            employees={employees}
            setEmployees={setEmployees}
            currentDate={currentDate}
            setCurrentDate={setCurrentDate}
            onGenerate={handleGenerateShifts}
            isLoading={isLoading}
          />
          <div className="flex-grow flex flex-col gap-8">
             {error && (
                <div className="bg-red-100 border-l-4 border-red-500 text-red-700 p-4 rounded-md" role="alert">
                    <p className="font-bold">エラー</p>
                    <p>{error}</p>
                </div>
            )}
            <ShiftTable
              employees={employees}
              shiftData={shiftData}
              dayEvents={dayEvents}
              year={currentDate.getFullYear()}
              month={currentDate.getMonth()}
              onUpdateShift={handleUpdateShift}
              onUpdateDayEvent={handleUpdateDayEvent}
              onBulkUpdateShifts={handleBulkUpdateShifts}
              onBulkFillHolidays={handleBulkFillHolidays}
            />
            <TimelineView
              employees={employees}
              shiftData={shiftData}
              year={currentDate.getFullYear()}
              month={currentDate.getMonth()}
            />
          </div>
        </div>
      </main>
    </div>
  );
}

export default App;