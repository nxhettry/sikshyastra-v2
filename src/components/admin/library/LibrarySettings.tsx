"use client";

import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { 
  Settings as SettingsIcon,
  Save,
  RotateCcw,
  DollarSign,
  Clock,
  Users,
  Book,
  AlertCircle
} from 'lucide-react';
import { toast } from 'sonner';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { useLibrarySettings, useUpdateLibrarySettings } from '@/hooks/library/useSettings';

const settingsSchema = z.object({
  // General Settings
  libraryName: z.string().min(1, 'Library name is required'),
  libraryCode: z.string().min(1, 'Library code is required'),
  
  // Borrowing Rules
  maxBooksStudent: z.number().min(1).max(20),
  maxBooksTeacher: z.number().min(1).max(50),
  maxBooksStaff: z.number().min(1).max(30),
  
  // Issue Duration (in days)
  issueDurationStudent: z.number().min(1).max(90),
  issueDurationTeacher: z.number().min(1).max(180),
  issueDurationStaff: z.number().min(1).max(120),
  
  // Fine Settings
  finePerDay: z.number().min(0),
  maxFineAmount: z.number().min(0),
  gracePeriodDays: z.number().min(0).max(7),
  
  // Notification Settings
  reminderDaysBefore: z.number().min(0).max(7),
  enableEmailNotifications: z.boolean(),
  enableSMSNotifications: z.boolean(),
  
  // Operational Settings
  autoRenewalEnabled: z.boolean(),
  maxRenewals: z.number().min(0).max(3),
  holidayCalculation: z.boolean(),
});

type SettingsFormData = z.infer<typeof settingsSchema>;

export function LibrarySettings() {
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isDirty },
    reset,
    watch,
  } = useForm<SettingsFormData>({
    resolver: zodResolver(settingsSchema),
    defaultValues: {
      // Mock default values
      libraryName: 'Sikshyastra Library',
      libraryCode: 'SIK',
      maxBooksStudent: 3,
      maxBooksTeacher: 10,
      maxBooksStaff: 5,
      issueDurationStudent: 14,
      issueDurationTeacher: 30,
      issueDurationStaff: 21,
      finePerDay: 5,
      maxFineAmount: 500,
      gracePeriodDays: 2,
      reminderDaysBefore: 3,
      enableEmailNotifications: true,
      enableSMSNotifications: false,
      autoRenewalEnabled: false,
      maxRenewals: 1,
      holidayCalculation: true,
    }
  });

  useEffect(() => {
    // Load current settings from API
    // useLibrarySettings hook will provide data; handled in effect below
    // kept for backwards compatibility
    // loadSettings();
  }, []);

  const { data: currentSettings, isLoading: settingsLoading } = useLibrarySettings();
  const updateSettings = useUpdateLibrarySettings();

  useEffect(() => {
    if (currentSettings) {
      // Map backend settings to form fields
      reset({
        libraryName: currentSettings.library?.name ?? 'Sikshyastra Library',
        libraryCode: currentSettings.library?.code ?? 'SIK',
        maxBooksStudent: currentSettings.borrowing?.maxBooksPerUser ?? 3,
        maxBooksTeacher: currentSettings.borrowing?.maxBooksPerUser ?? 10,
        maxBooksStaff: currentSettings.borrowing?.maxBooksPerUser ?? 5,
        issueDurationStudent: currentSettings.borrowing?.defaultLoanPeriodDays ?? 14,
        issueDurationTeacher: currentSettings.borrowing?.defaultLoanPeriodDays ?? 30,
        issueDurationStaff: currentSettings.borrowing?.defaultLoanPeriodDays ?? 21,
        finePerDay: currentSettings.fines?.finePerDayRate ?? 5,
        maxFineAmount: currentSettings.fines?.maxFineAmount ?? 500,
        gracePeriodDays: currentSettings.fines?.gracePeriodDays ?? 2,
        reminderDaysBefore: currentSettings.notifications?.dueDateReminderDays ?? 3,
        enableEmailNotifications: currentSettings.notifications?.enableEmailNotifications ?? true,
        enableSMSNotifications: currentSettings.notifications?.enableSMSNotifications ?? false,
        autoRenewalEnabled: currentSettings.system?.autoCalculateFines ?? false,
        maxRenewals: currentSettings.borrowing?.maxRenewalTimes ?? 1,
        holidayCalculation: true,
      });
    }
  }, [currentSettings, reset]);

  const onSubmit = async (data: SettingsFormData) => {
    setIsSaving(true);
    try {
      // Map form fields back to backend shape (partial update)
      const payload: any = {
        library: {
          name: data.libraryName,
          code: data.libraryCode,
        },
        borrowing: {
          maxBooksPerUser: data.maxBooksStudent,
          defaultLoanPeriodDays: data.issueDurationStudent,
          maxRenewalTimes: data.maxRenewals,
        },
        fines: {
          finePerDayRate: data.finePerDay,
          maxFineAmount: data.maxFineAmount,
          gracePeriodDays: data.gracePeriodDays,
        },
        notifications: {
          enableEmailNotifications: data.enableEmailNotifications,
          enableSMSNotifications: data.enableSMSNotifications,
          dueDateReminderDays: data.reminderDaysBefore,
        },
        system: {
          autoCalculateFines: data.autoRenewalEnabled,
        },
      };

      await updateSettings.mutateAsync(payload);
      toast.success('Settings saved successfully!');
    } catch (error: any) {
      console.error('Error saving settings:', error);
      toast.error(error?.message || 'Failed to save settings');
    } finally {
      setIsSaving(false);
    }
  };

  const resetToDefaults = () => {
    reset();
    toast.info('Settings reset to defaults');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Library Settings</h1>
          <p className="text-muted-foreground">
            Configure library rules, borrowing limits, and operational settings
          </p>
        </div>
        <div className="flex items-center gap-2 text-muted-foreground">
          <SettingsIcon className="h-5 w-5" />
          <span className="text-sm">System Configuration</span>
        </div>
      </div>

      {isDirty && (
        <Alert>
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            You have unsaved changes. Don't forget to save your settings.
          </AlertDescription>
        </Alert>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        {/* General Settings */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <SettingsIcon className="h-5 w-5" />
              General Settings
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="libraryName">Library Name</Label>
                <Input
                  id="libraryName"
                  {...register('libraryName')}
                  placeholder="Enter library name"
                />
                {errors.libraryName && (
                  <p className="text-sm text-red-600">{errors.libraryName.message}</p>
                )}
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="libraryCode">Library Code</Label>
                <Input
                  id="libraryCode"
                  {...register('libraryCode')}
                  placeholder="Enter library code (e.g., SIK)"
                  className="uppercase"
                />
                {errors.libraryCode && (
                  <p className="text-sm text-red-600">{errors.libraryCode.message}</p>
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Borrowing Limits */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="h-5 w-5" />
              Borrowing Limits
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label htmlFor="maxBooksStudent">Maximum Books - Students</Label>
                <Input
                  id="maxBooksStudent"
                  type="number"
                  min="1"
                  max="20"
                  {...register('maxBooksStudent', { valueAsNumber: true })}
                />
                {errors.maxBooksStudent && (
                  <p className="text-sm text-red-600">{errors.maxBooksStudent.message}</p>
                )}
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="maxBooksTeacher">Maximum Books - Teachers</Label>
                <Input
                  id="maxBooksTeacher"
                  type="number"
                  min="1"
                  max="50"
                  {...register('maxBooksTeacher', { valueAsNumber: true })}
                />
                {errors.maxBooksTeacher && (
                  <p className="text-sm text-red-600">{errors.maxBooksTeacher.message}</p>
                )}
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="maxBooksStaff">Maximum Books - Staff</Label>
                <Input
                  id="maxBooksStaff"
                  type="number"
                  min="1"
                  max="30"
                  {...register('maxBooksStaff', { valueAsNumber: true })}
                />
                {errors.maxBooksStaff && (
                  <p className="text-sm text-red-600">{errors.maxBooksStaff.message}</p>
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Issue Duration */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Clock className="h-5 w-5" />
              Issue Duration (Days)
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label htmlFor="issueDurationStudent">Students</Label>
                <Input
                  id="issueDurationStudent"
                  type="number"
                  min="1"
                  max="90"
                  {...register('issueDurationStudent', { valueAsNumber: true })}
                />
                {errors.issueDurationStudent && (
                  <p className="text-sm text-red-600">{errors.issueDurationStudent.message}</p>
                )}
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="issueDurationTeacher">Teachers</Label>
                <Input
                  id="issueDurationTeacher"
                  type="number"
                  min="1"
                  max="180"
                  {...register('issueDurationTeacher', { valueAsNumber: true })}
                />
                {errors.issueDurationTeacher && (
                  <p className="text-sm text-red-600">{errors.issueDurationTeacher.message}</p>
                )}
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="issueDurationStaff">Staff</Label>
                <Input
                  id="issueDurationStaff"
                  type="number"
                  min="1"
                  max="120"
                  {...register('issueDurationStaff', { valueAsNumber: true })}
                />
                {errors.issueDurationStaff && (
                  <p className="text-sm text-red-600">{errors.issueDurationStaff.message}</p>
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Fine Settings */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <DollarSign className="h-5 w-5" />
              Fine Settings
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label htmlFor="finePerDay">Fine per Day (NPR)</Label>
                <Input
                  id="finePerDay"
                  type="number"
                  min="0"
                  step="0.01"
                  {...register('finePerDay', { valueAsNumber: true })}
                />
                {errors.finePerDay && (
                  <p className="text-sm text-red-600">{errors.finePerDay.message}</p>
                )}
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="maxFineAmount">Maximum Fine Amount (NPR)</Label>
                <Input
                  id="maxFineAmount"
                  type="number"
                  min="0"
                  {...register('maxFineAmount', { valueAsNumber: true })}
                />
                {errors.maxFineAmount && (
                  <p className="text-sm text-red-600">{errors.maxFineAmount.message}</p>
                )}
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="gracePeriodDays">Grace Period (Days)</Label>
                <Input
                  id="gracePeriodDays"
                  type="number"
                  min="0"
                  max="7"
                  {...register('gracePeriodDays', { valueAsNumber: true })}
                />
                {errors.gracePeriodDays && (
                  <p className="text-sm text-red-600">{errors.gracePeriodDays.message}</p>
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Notification Settings */}
        <Card>
          <CardHeader>
            <CardTitle>Notification Settings</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="reminderDaysBefore">Reminder Days Before Due</Label>
                <Input
                  id="reminderDaysBefore"
                  type="number"
                  min="0"
                  max="7"
                  {...register('reminderDaysBefore', { valueAsNumber: true })}
                />
                {errors.reminderDaysBefore && (
                  <p className="text-sm text-red-600">{errors.reminderDaysBefore.message}</p>
                )}
              </div>
            </div>

            <Separator />
            
            <div className="space-y-3">
              <div className="flex items-center space-x-2">
                <input
                  type="checkbox"
                  id="enableEmailNotifications"
                  {...register('enableEmailNotifications')}
                  className="rounded border-gray-300"
                />
                <Label htmlFor="enableEmailNotifications">Enable Email Notifications</Label>
              </div>
              
              <div className="flex items-center space-x-2">
                <input
                  type="checkbox"
                  id="enableSMSNotifications"
                  {...register('enableSMSNotifications')}
                  className="rounded border-gray-300"
                />
                <Label htmlFor="enableSMSNotifications">Enable SMS Notifications</Label>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Operational Settings */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Book className="h-5 w-5" />
              Operational Settings
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="maxRenewals">Maximum Renewals Allowed</Label>
                <Input
                  id="maxRenewals"
                  type="number"
                  min="0"
                  max="3"
                  {...register('maxRenewals', { valueAsNumber: true })}
                />
                {errors.maxRenewals && (
                  <p className="text-sm text-red-600">{errors.maxRenewals.message}</p>
                )}
              </div>
            </div>

            <Separator />
            
            <div className="space-y-3">
              <div className="flex items-center space-x-2">
                <input
                  type="checkbox"
                  id="autoRenewalEnabled"
                  {...register('autoRenewalEnabled')}
                  className="rounded border-gray-300"
                />
                <Label htmlFor="autoRenewalEnabled">Enable Auto-Renewal</Label>
              </div>
              
              <div className="flex items-center space-x-2">
                <input
                  type="checkbox"
                  id="holidayCalculation"
                  {...register('holidayCalculation')}
                  className="rounded border-gray-300"
                />
                <Label htmlFor="holidayCalculation">Exclude Holidays in Due Date Calculation</Label>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Action Buttons */}
        <div className="flex justify-end gap-3">
          <Button
            type="button"
            variant="outline"
            onClick={resetToDefaults}
            className="gap-2"
          >
            <RotateCcw className="h-4 w-4" />
            Reset to Defaults
          </Button>
          
          <Button
            type="submit"
            disabled={isSaving || !isDirty}
            className="gap-2"
          >
            {isSaving && <div className="animate-spin rounded-full w-4 h-4 border-b-2 border-white"></div>}
            <Save className="h-4 w-4" />
            Save Settings
          </Button>
        </div>
      </form>
    </div>
  );
}