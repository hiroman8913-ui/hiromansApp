import React, { useState, useRef, useEffect } from 'react';
import type { Employee, ShiftData, DayEvent } from '../types';
import { SHIFT_TYPES, EVENT_TYPES, EVENT_STYLES } from '../constants';

interface ShiftTableProps {
  employees: Employee[];
  shiftData: ShiftData;
  dayEvents: DayEvent;
  year: number;
  month: number;
  onUpdateShift: (employeeId: string, day: number, shift: string) => void;
  onUpdateDayEvent: (dateKey: string, events: string[]) => void;
  onBulkUpdateShifts: (employeeId: string, shift: '早' | '遅') => void;
  onBulkFillHolidays: (employeeId: string) => void;
}

const SHIFT_OPTIONS = ['早', '遅', '休', '希', '有給'];

// --- Shift Edit Popover ---
interface ShiftEditPopoverProps {
  top: number;
  left: number;
  onSelect: (shift: string) => void;
  onClose: () => void;
}

const ShiftEditPopover: React.FC<ShiftEditPopoverProps> = ({ top, left, onSelect, onClose }) => {
    const ref = useRef<HTMLDivElement>(null);
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (ref.current && !ref.current.contains(event.target as Node)) {
                onClose();
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, [ref, onClose]);

    const getShiftStyle = (shift: string) => SHIFT_TYPES[shift] || SHIFT_TYPES['デフォルト'];

    return (
        <div ref={ref} style={{ top, left }} className="absolute z-20 bg-white rounded-md shadow-lg border p-1 flex flex-col gap-1 min-w-[80px]">
            {SHIFT_OPTIONS.map(shift => {
                 const style = getShiftStyle(shift);
                 return (
                    <button key={shift} onClick={() => onSelect(shift)} className={`text-left p-2 rounded-md text-sm font-semibold hover:opacity-80 transition-opacity ${style.bgColor} ${style.color}`}>
                        {shift}
                    </button>
                );
            })}
            <div className="border-t border-gray-200 my-1"></div>
            <button onClick={() => onSelect('')} className="text-left p-2 rounded-md text-sm text-gray-700 hover:bg-gray-100 transition-colors">
                クリア
            </button>
        </div>
    );
};


// --- Event Edit Popover ---
interface EventEditPopoverProps {
  top: number;
  left: number;
  currentEvents: string[];
  onSave: (events: string[]) => void;
  onClose: () => void;
}

const EventEditPopover: React.FC<EventEditPopoverProps> = ({ top, left, currentEvents, onSave, onClose }) => {
    const ref = useRef<HTMLDivElement>(null);
    const [selectedEvents, setSelectedEvents] = useState<string[]>(currentEvents);

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (ref.current && !ref.current.contains(event.target as Node)) {
                onClose();
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, [ref, onClose]);

    const handleToggle = (event: string) => {
        setSelectedEvents(prev => prev.includes(event) ? prev.filter(e => e !== event) : [...prev, event]);
    };
    
    const handleSave = () => {
        onSave(selectedEvents);
        onClose();
    };

    return (
        <div ref={ref} style={{ top, left }} className="absolute z-20 bg-white rounded-md shadow-lg border p-3 flex flex-col gap-3 min-w-[150px]">
            <p className="text-sm font-semibold text-gray-700">イベント選択</p>
            <div className="flex flex-col gap-2">
                {EVENT_TYPES.map(event => (
                    <label key={event} className="flex items-center space-x-2 cursor-pointer">
                        <input type="checkbox" checked={selectedEvents.includes(event)} onChange={() => handleToggle(event)} className="h-4 w-4 text-indigo-600 border-gray-300 rounded focus:ring-indigo-500" />
                        <span className="text-sm">{event}</span>
                    </label>
                ))}
            </div>
            <button onClick={handleSave} className="w-full mt-2 bg-indigo-600 text-white font-semibold py-1.5 px-3 rounded-md hover:bg-indigo-700 text-sm focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 transition-colors">
                保存
            </button>
        </div>
    );
};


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

const formatDateKey = (date: Date): string => `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`;


// --- Main Component ---
export const ShiftTable: React.FC<ShiftTableProps> = ({ employees, shiftData, dayEvents, year, month, onUpdateShift, onUpdateDayEvent, onBulkUpdateShifts, onBulkFillHolidays }) => {
  const daysOfShiftPeriod = getShiftPeriod(year, month);
  const startDate = daysOfShiftPeriod[0];
  const endDate = daysOfShiftPeriod[daysOfShiftPeriod.length - 1];
  const tableContainerRef = useRef<HTMLDivElement>(null);

  const [editingCell, setEditingCell] = useState<{ employeeId: string; day: number; top: number; left: number } | null>(null);
  const [editingEvent, setEditingEvent] = useState<{ dateKey: string; top: number; left: number } | null>(null);


  const handleCellClick = (event: React.MouseEvent, employeeId: string, day: number) => {
    const cell = event.currentTarget;
    const container = tableContainerRef.current;
    if(!container) return;

    const containerRect = container.getBoundingClientRect();
    const cellRect = cell.getBoundingClientRect();

    setEditingCell({
        employeeId,
        day,
        top: cellRect.top - containerRect.top + cellRect.height,
        left: cellRect.left - containerRect.top,
    });
  };
  
  const handleEventCellClick = (event: React.MouseEvent, date: Date) => {
    const cell = event.currentTarget;
    const container = tableContainerRef.current;
    if (!container) return;

    const containerRect = container.getBoundingClientRect();
    const cellRect = cell.getBoundingClientRect();
    
    setEditingEvent({
      dateKey: formatDateKey(date),
      top: cellRect.top - containerRect.top + cellRect.height,
      left: cellRect.left - containerRect.top,
    });
  };

  const title = `${startDate.getFullYear()}年${startDate.getMonth() + 1}月${startDate.getDate()}日 〜 ${endDate.getFullYear()}年${endDate.getMonth() + 1}月${endDate.getDate()}日 シフト表`;

  const sortedEmployees = [...employees].sort((a, b) => {
    if (a.isPartTime === b.isPartTime) return 0;
    return a.isPartTime ? 1 : -1;
  });

  return (
    <div ref={tableContainerRef} className="relative bg-white p-6 rounded-xl shadow-lg flex-grow overflow-x-auto">
      <h2 className="text-2xl font-bold text-gray-800 mb-4">{title}</h2>
      {employees.length === 0 ? (
        <div className="flex items-center justify-center h-full min-h-96 bg-gray-50 rounded-lg">
          <p className="text-gray-500">従業員を追加してシフトを生成してください。</p>
        </div>
      ) : (
        <table className="min-w-full border-collapse">
          <thead>
            <tr className="bg-gray-100">
              <th className="sticky left-0 bg-gray-100 p-3 text-sm font-semibold text-gray-600 border-b-2 border-gray-300 z-10 text-left align-bottom" rowSpan={2}>名前</th>
              <th className="p-3 text-sm font-semibold text-gray-600 border-b-2 border-gray-300 text-left align-bottom" rowSpan={2}>社員番号</th>
              <th className="p-3 text-sm font-semibold text-gray-600 border-b-2 border-gray-300 text-left align-bottom" rowSpan={2}>種別</th>
              {daysOfShiftPeriod.map((day) => {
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
            <tr className="bg-gray-50">
                {daysOfShiftPeriod.map((day) => {
                    const dateKey = formatDateKey(day);
                    const events = dayEvents[dateKey] || [];
                    const eventCount = events.length;
                    return (
                        <th key={`${day.toISOString()}-event`} className="p-1 text-xs font-medium text-gray-500 border-b-2 border-gray-300 text-center cursor-pointer hover:bg-gray-200" onClick={(e) => handleEventCellClick(e, day)}>
                             <div className="flex flex-col items-center justify-center h-full min-h-[36px]">
                                {eventCount === 0 ? (
                                    <span className="text-gray-400">＋</span>
                                ) : eventCount <= 2 ? (
                                    <div className="flex flex-col items-center justify-center gap-0.5">
                                        {events.map(event => <span key={event} className={`text-xs px-1.5 py-0.5 rounded-full whitespace-nowrap ${EVENT_STYLES[event]}`}>{event}</span>)}
                                    </div>
                                ) : (
                                    <div className="grid grid-cols-2 gap-0.5">
                                        {EVENT_TYPES.map(event => events.includes(event) && <span key={event} className={`text-[10px] leading-tight px-1 py-0.5 rounded whitespace-nowrap ${EVENT_STYLES[event]}`}>{event}</span>)}
                                    </div>
                                )}
                            </div>
                        </th>
                    );
                })}
            </tr>
          </thead>
          <tbody>
            {sortedEmployees.map((employee, index) => (
              <tr key={employee.id} className={`group ${index % 2 === 0 ? 'bg-white' : 'bg-gray-50'}`}>
                <td className="sticky left-0 p-3 text-sm font-medium text-gray-900 border-b border-gray-200 z-10 whitespace-nowrap" style={{ backgroundColor: index % 2 === 0 ? '#fff' : '#f9fafb' }}>
                    <div className="flex items-center justify-between gap-2">
                        <span>{employee.name}</span>
                        <div className="flex items-center space-x-1 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity duration-200">
                            {!employee.isPartTime ? (
                                <>
                                    <button
                                        onClick={() => onBulkUpdateShifts(employee.employeeId, '早')}
                                        className="p-1 px-2 text-xs font-semibold bg-sky-100 text-sky-800 rounded hover:bg-sky-200 transition-colors"
                                        title="この従業員の全ての勤務日を早番に設定（休日などは除く）">
                                        全て早
                                    </button>
                                    <button
                                        onClick={() => onBulkUpdateShifts(employee.employeeId, '遅')}
                                        className="p-1 px-2 text-xs font-semibold bg-amber-100 text-amber-800 rounded hover:bg-amber-200 transition-colors"
                                        title="この従業員の全ての勤務日を遅番に設定（休日などは除く）">
                                        全て遅
                                    </button>
                                </>
                            ) : (
                                <button
                                    onClick={() => onBulkFillHolidays(employee.employeeId)}
                                    className="p-1 px-2 text-xs font-semibold bg-gray-200 text-gray-800 rounded hover:bg-gray-300 transition-colors"
                                    title="空いている日を全て休みに設定（入力済みシフトは除く）">
                                    休日一括
                                </button>
                            )}
                        </div>
                    </div>
                </td>
                <td className="p-3 text-sm text-gray-500 border-b border-gray-200 whitespace-nowrap">{employee.employeeId}</td>
                <td className="p-3 text-sm text-gray-500 border-b border-gray-200 whitespace-nowrap">
                    {employee.isPartTime ? 
                        <span className="px-2 py-1 text-xs font-semibold text-purple-800 bg-purple-100 rounded-full">バイト</span> : 
                        <span className="px-2 py-1 text-xs font-semibold text-blue-800 bg-blue-100 rounded-full">従業員</span>
                    }
                </td>
                {daysOfShiftPeriod.map((day) => {
                    const shift = shiftData[employee.employeeId]?.[day.getDate()] || '';
                    const style = SHIFT_TYPES[shift] || SHIFT_TYPES['デフォルト'];
                    return (
                        <td 
                            key={day.toISOString()} 
                            className={`p-3 text-sm border-b border-gray-200 text-center font-semibold cursor-pointer hover:bg-gray-200 transition-colors ${style.bgColor} ${style.color}`}
                            onClick={(e) => handleCellClick(e, employee.employeeId, day.getDate())}
                        >
                            {shift}
                        </td>
                    );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {editingCell && (
        <ShiftEditPopover
            top={editingCell.top}
            left={editingCell.left}
            onSelect={(shift) => {
                onUpdateShift(editingCell.employeeId, editingCell.day, shift);
                setEditingCell(null);
            }}
            onClose={() => setEditingCell(null)}
        />
    )}
    {editingEvent && (
        <EventEditPopover
            top={editingEvent.top}
            left={editingEvent.left}
            currentEvents={dayEvents[editingEvent.dateKey] || []}
            onSave={(events) => {
                onUpdateDayEvent(editingEvent.dateKey, events);
                setEditingEvent(null);
            }}
            onClose={() => setEditingEvent(null)}
        />
    )}
    </div>
  );
};