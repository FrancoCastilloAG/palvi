'use client'

import { useState, useEffect } from 'react'
import { MdCalendarToday } from 'react-icons/md'
import { TimeWindow } from '../types/analytics'

interface TimeWindowSelectorProps {
  current: TimeWindow
  onChange: (window: TimeWindow) => void
  onCustomRange?: (startDate: string, endDate: string) => void
  lastUpdatedSeconds?: number
}

const TIME_WINDOW_LABELS: Record<TimeWindow, string> = {
  [TimeWindow.SEVEN_DAYS]: 'Last 7 days',
  [TimeWindow.THIRTY_DAYS]: 'Last 30 days',
  [TimeWindow.NINETY_DAYS]: 'Last 90 days',
  [TimeWindow.ONE_YEAR]: 'Last 365 days',
  [TimeWindow.CUSTOM]: 'Custom',
}

const QUICK_OPTIONS: TimeWindow[] = [
  TimeWindow.SEVEN_DAYS,
  TimeWindow.THIRTY_DAYS,
  TimeWindow.NINETY_DAYS,
  TimeWindow.ONE_YEAR,
  TimeWindow.CUSTOM,
]

export function TimeWindowSelector({
  current,
  onChange,
  onCustomRange,
  lastUpdatedSeconds,
}: TimeWindowSelectorProps) {
  const [showCustomPicker, setShowCustomPicker] = useState(current === TimeWindow.CUSTOM)
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [customLabel, setCustomLabel] = useState('')
  const [validationError, setValidationError] = useState('')

  useEffect(() => {
    setShowCustomPicker(current === TimeWindow.CUSTOM)
  }, [current])

  const handleQuickSelect = (window: TimeWindow) => {
    if (window === TimeWindow.CUSTOM) {
      setShowCustomPicker(true)
      setValidationError('')
    } else {
      setShowCustomPicker(false)
      setValidationError('')
      onChange(window)
    }
  }

  const validateDates = (): boolean => {
    if (!startDate || !endDate) {
      setValidationError('Please select both dates')
      return false
    }
    if (startDate >= endDate) {
      setValidationError('Start date must be before end date')
      return false
    }
    setValidationError('')
    return true
  }

  const handleApplyCustom = () => {
    if (validateDates()) {
      setCustomLabel(`${startDate} to ${endDate}`)
      onChange(TimeWindow.CUSTOM)
      onCustomRange?.(startDate, endDate)
      setShowCustomPicker(false)
    }
  }

  const handleCancel = () => {
    setShowCustomPicker(false)
    setStartDate('')
    setEndDate('')
    setValidationError('')
  }

  const getDisplayLabel = (): string => {
    if (current === TimeWindow.CUSTOM) {
      return customLabel || 'Custom'
    }
    return TIME_WINDOW_LABELS[current] || 'Select period'
  }

  return (
    <div className="flex flex-col gap-3">
      {/* Button Group */}
      <div className="flex flex-wrap gap-2 sm:gap-1">
        {QUICK_OPTIONS.map((window) => (
          <button
            key={window}
            onClick={() => handleQuickSelect(window)}
            className={`
              px-3 py-2 rounded-lg font-medium text-sm transition-all duration-200
              whitespace-nowrap
              ${
                current === window
                  ? 'bg-indigo-600 text-white shadow-md hover:bg-indigo-700'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }
            `}
          >
            {window === TimeWindow.CUSTOM ? (
              <span className="flex items-center gap-1">
                <MdCalendarToday size={14} />
                {window === TimeWindow.CUSTOM ? 'Custom' : TIME_WINDOW_LABELS[window]}
              </span>
            ) : (
              TIME_WINDOW_LABELS[window]
            )}
          </button>
        ))}
      </div>

      {/* Custom Date Picker */}
      {showCustomPicker && (
        <div className="mt-3 p-4 bg-gray-50 rounded-lg border border-gray-200 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="flex flex-col gap-1">
              <label htmlFor="start-date" className="text-sm font-medium text-gray-700">
                From
              </label>
              <input
                id="start-date"
                type="date"
                value={startDate}
                onChange={(e) => {
                  setStartDate(e.target.value)
                  setValidationError('')
                }}
                className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
              />
            </div>
            <div className="flex flex-col gap-1">
              <label htmlFor="end-date" className="text-sm font-medium text-gray-700">
                To
              </label>
              <input
                id="end-date"
                type="date"
                value={endDate}
                onChange={(e) => {
                  setEndDate(e.target.value)
                  setValidationError('')
                }}
                className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
              />
            </div>
          </div>

          {validationError && (
            <p className="text-sm text-red-600 font-medium">{validationError}</p>
          )}

          <div className="flex gap-2 justify-end">
            <button
              onClick={handleCancel}
              className="px-3 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={handleApplyCustom}
              className="px-3 py-2 text-sm font-medium text-white bg-indigo-600 rounded-lg hover:bg-indigo-700 transition-colors"
            >
              Apply
            </button>
          </div>
        </div>
      )}

      {/* Selected Period Label */}
      <div className="flex items-center justify-between text-sm">
        <span className="text-gray-600">
          <span className="font-medium">{getDisplayLabel()}</span>
        </span>
        {lastUpdatedSeconds !== undefined && (
          <span className="text-gray-400 text-xs">
            Last updated: {lastUpdatedSeconds}s ago
          </span>
        )}
      </div>
    </div>
  )
}
