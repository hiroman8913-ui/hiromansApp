import React, { useState } from 'react';
import type { Employee } from '../types';

interface ControlPanelProps {
  employees: Employee[];
  setEmployees: React.Dispatch<React.SetStateAction<Employee[]>>;
  currentDate: Date;
  setCurrentDate: React.Dispatch<React.SetStateAction<Date>>;
  onGenerate: () => void;
  isLoading: boolean;
}

const UserIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2 text-gray-400" viewBox="0 0 20 20" fill="currentColor">
        <path fillRule="evenodd" d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" clipRule="evenodd" />
    </svg>
);

export const ControlPanel: React.FC<ControlPanelProps> = ({
  employees,
  setEmployees,
  currentDate,
  setCurrentDate,
  onGenerate,
  isLoading,
}) => {
  const [name, setName] = useState('');
  const [employeeId, setEmployeeId] = useState('');
  const [isPartTime, setIsPartTime] = useState(false);

  const handleAddEmployee = (e: React.FormEvent) => {
    e.preventDefault();
    if (name && employeeId) {
      setEmployees([
        ...employees,
        { id: crypto.randomUUID(), name, employeeId, isPartTime },
      ]);
      setName('');
      setEmployeeId('');
      setIsPartTime(false);
    }
  };

  const handleRemoveEmployee = (id: string) => {
    setEmployees(employees.filter((emp) => emp.id !== id));
  };

  const handleMonthChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const newDate = new Date(currentDate);
    newDate.setMonth(parseInt(e.target.value));
    setCurrentDate(newDate);
  };
  
  const handleYearChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const newDate = new Date(currentDate);
    newDate.setFullYear(parseInt(e.target.value));
    setCurrentDate(newDate);
  };

  const years = Array.from({ length: 5 }, (_, i) => new Date().getFullYear() - 2 + i);
  const months = Array.from({ length: 12 }, (_, i) => i);

  const sortedEmployees = [...employees].sort((a, b) => {
    if (a.isPartTime === b.isPartTime) return 0;
    return a.isPartTime ? 1 : -1;
  });


  return (
    <div className="w-full lg:w-80 xl:w-96 flex-shrink-0 bg-white p-6 space-y-8 rounded-xl shadow-lg">
      <div>
        <h2 className="text-xl font-bold text-gray-800 mb-4">従業員管理</h2>
        <form onSubmit={handleAddEmployee} className="space-y-4">
          <input
            type="text"
            placeholder="名前"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
            required
          />
          <input
            type="text"
            placeholder="社員番号"
            value={employeeId}
            onChange={(e) => setEmployeeId(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
            required
          />
          <div className="flex items-center">
            <input
              type="checkbox"
              id="isPartTime"
              checked={isPartTime}
              onChange={(e) => setIsPartTime(e.target.checked)}
              className="h-4 w-4 text-indigo-600 border-gray-300 rounded focus:ring-indigo-500"
            />
            <label htmlFor="isPartTime" className="ml-2 block text-sm text-gray-900">
              アルバイト
            </label>
          </div>
          <button
            type="submit"
            className="w-full bg-indigo-600 text-white font-semibold py-2 px-4 rounded-md hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 transition-colors duration-200"
          >
            従業員を追加
          </button>
        </form>
      </div>

      <div className="border-t border-gray-200 pt-6">
        <h3 className="text-lg font-semibold text-gray-700 mb-3">従業員リスト</h3>
        <ul className="space-y-3 max-h-60 overflow-y-auto pr-2">
            {employees.length > 0 ? sortedEmployees.map((emp) => (
            <li key={emp.id} className="flex items-center justify-between bg-gray-50 p-3 rounded-md">
                <div className="flex items-center">
                    <UserIcon />
                    <div>
                        <p className="font-medium text-gray-900">{emp.name}</p>
                        <p className="text-xs text-gray-500">ID: {emp.employeeId} {emp.isPartTime && '(バイト)'}</p>
                    </div>
                </div>
              <button
                onClick={() => handleRemoveEmployee(emp.id)}
                className="text-gray-400 hover:text-red-500 transition-colors"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm4 0a1 1 0 012 0v6a1 1 0 11-2 0V8z" clipRule="evenodd" />
                </svg>
              </button>
            </li>
          )) : <p className="text-sm text-gray-500">従業員を追加してください。</p>}
        </ul>
      </div>

      <div className="border-t border-gray-200 pt-6">
        <h2 className="text-xl font-bold text-gray-800 mb-4">シフト生成</h2>
        <div className="flex gap-4 mb-4">
            <select value={currentDate.getFullYear()} onChange={handleYearChange} className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500">
                {years.map(year => <option key={year} value={year}>{year}年</option>)}
            </select>
            <select value={currentDate.getMonth()} onChange={handleMonthChange} className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500">
                {months.map(month => <option key={month} value={month}>{month + 1}月</option>)}
            </select>
        </div>
        <button
          onClick={onGenerate}
          disabled={isLoading || employees.length === 0}
          className="w-full flex justify-center items-center bg-green-600 text-white font-bold py-3 px-4 rounded-md hover:bg-green-700 disabled:bg-gray-400 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500 transition-all duration-200"
        >
          {isLoading ? (
            <>
                <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                生成中...
            </>
          ) : (
            'AIでシフトを自動生成'
          )}
        </button>
      </div>
    </div>
  );
};