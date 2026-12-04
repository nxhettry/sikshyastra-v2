"use client";

import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { userFormSchema, type UserFormSchemaType } from "./schema";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { 
  Loader2, 
  Eye, 
  EyeOff, 
  User, 
  Mail, 
  Phone, 
  MapPin, 
  Lock, 
  UserCheck,
  Shield,
  GraduationCap,
  Users,
  Calculator,
  BookOpen,
  Crown,
  UserCog,
  Heart,
  CheckCircle2,
  AlertCircle,
  Info
} from "lucide-react";
import { useCreateUser } from "../hooks/useUser";

interface UserFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
}

// Role configurations with icons and descriptions
const roleConfig = {
  principal: {
    icon: Crown,
    color: "bg-purple-100 text-purple-800 border-purple-200",
    description: "School administrator with full access"
  },
  admin: {
    icon: UserCog,
    color: "bg-red-100 text-red-800 border-red-200",
    description: "System administrator"
  },
  teacher: {
    icon: GraduationCap,
    color: "bg-blue-100 text-blue-800 border-blue-200",
    description: "Teaching staff member"
  },
  coordinator: {
    icon: Users,
    color: "bg-green-100 text-green-800 border-green-200",
    description: "Department coordinator"
  },
  viceprincipal: {
    icon: Shield,
    color: "bg-orange-100 text-orange-800 border-orange-200",
    description: "Assistant to principal"
  },
  accountant: {
    icon: Calculator,
    color: "bg-yellow-100 text-yellow-800 border-yellow-200",
    description: "Financial management staff"
  },
  librarian: {
    icon: BookOpen,
    color: "bg-teal-100 text-teal-800 border-teal-200",
    description: "Library management staff"
  },
  student: {
    icon: User,
    color: "bg-indigo-100 text-indigo-800 border-indigo-200",
    description: "Student user account"
  },
  parent: {
    icon: Heart,
    color: "bg-pink-100 text-pink-800 border-pink-200",
    description: "Parent or guardian account"
  }
} as const;

// Password strength checker
const getPasswordStrength = (password: string): { score: number; feedback: string; color: string } => {
  let score = 0;
  const feedback: string[] = [];
  
  if (password.length >= 8) score += 20;
  else feedback.push("At least 8 characters");
  
  if (/[a-z]/.test(password)) score += 20;
  else feedback.push("Lowercase letter");
  
  if (/[A-Z]/.test(password)) score += 20;
  else feedback.push("Uppercase letter");
  
  if (/\d/.test(password)) score += 20;
  else feedback.push("Number");
  
  if (/[!@#$%^&*(),.?":{}|<>]/.test(password)) score += 20;
  else feedback.push("Special character");
  
  const strengthText = score < 40 ? "Weak" : score < 80 ? "Medium" : "Strong";
  const color = score < 40 ? "text-red-500" : score < 80 ? "text-yellow-500" : "text-green-500";
  
  return {
    score,
    feedback: feedback.length > 0 ? `Missing: ${feedback.join(", ")}` : "Strong password!",
    color
  };
};

// Username generator
const generateUsername = (fullName: string): string => {
  if (!fullName) return "";
  
  return fullName
    .toLowerCase()
    .replace(/[^a-zA-Z\s]/g, "")
    .split(" ")
    .filter(word => word.length > 0)
    .join(".")
    .substring(0, 20);
};

const UserForm = ({ open, onOpenChange }: UserFormProps) => {
  const [showPassword, setShowPassword] = useState(false);
  const [currentStep, setCurrentStep] = useState(1);
  const totalSteps = 3;

  const createUserMutation = useCreateUser();

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting, dirtyFields },
    reset,
    setValue,
    watch,
    trigger,
  } = useForm<UserFormSchemaType>({
    defaultValues: {
      fullname: "",
      email: "",
      phone: "",
      password: "",
      address: "",
      role: "teacher",
      isActive: true,
    },
    resolver: zodResolver(userFormSchema),
    mode: "onBlur"
  });

  const watchedFields = watch();
  const passwordStrength = getPasswordStrength(watchedFields.password || "");
  
  // Auto-generate username when fullname changes
  useEffect(() => {
    const generatedUsername = generateUsername(watchedFields.fullname);
    if (generatedUsername && !dirtyFields.email) {
      setValue("email", `${generatedUsername}@school.edu.np`);
    }
  }, [watchedFields.fullname, setValue, dirtyFields.email]);

  const nextStep = async () => {
    let fieldsToValidate: (keyof UserFormSchemaType)[] = [];
    
    if (currentStep === 1) {
      fieldsToValidate = ["fullname", "email", "phone"];
    } else if (currentStep === 2) {
      fieldsToValidate = ["role", "password", "address"];
    }
    
    const isStepValid = await trigger(fieldsToValidate);
    if (isStepValid && currentStep < totalSteps) {
      setCurrentStep(currentStep + 1);
    }
  };

  const prevStep = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
    }
  };

  const onSubmit = async (data: UserFormSchemaType) => {
    await createUserMutation.mutateAsync(data, {
      onSuccess: () => {
        reset();
        setCurrentStep(1);
        onOpenChange(false);
      },
    });
  };

  const handleClose = () => {
    reset();
    setCurrentStep(1);
    onOpenChange(false);
  };

  const stepTitles = [
    "Personal Information",
    "Account Details", 
    "Review & Create"
  ];

  return (
    <Sheet open={open} onOpenChange={handleClose}>
      <SheetContent side="right" className="w-[640px] max-w-[90vw] h-full overflow-y-auto">
        <SheetHeader className="pb-6 border-b">
          <SheetTitle className="text-xl flex items-center gap-2">
            <UserCheck className="h-5 w-5" />
            Add New User
          </SheetTitle>
          <SheetDescription className="text-base">
            Create a new user account with role-based permissions
          </SheetDescription>
          
          {/* Progress indicator */}
          <div className="mt-4 space-y-3">
            <div className="flex items-center gap-2 text-sm font-medium">
              <span>Step {currentStep} of {totalSteps}:</span>
              <span className="text-blue-600">{stepTitles[currentStep - 1]}</span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-2">
              <div 
                className="bg-blue-600 h-2 rounded-full transition-all duration-300 ease-in-out" 
                style={{ width: `${(currentStep / totalSteps) * 100}%` }}
              />
            </div>
          </div>
        </SheetHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="mt-6">
          {/* Step 1: Personal Information */}
          {currentStep === 1 && (
            <div className="space-y-6">
              <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
                <div className="flex items-center gap-2 mb-2">
                  <Info className="h-4 w-4 text-blue-600" />
                  <span className="font-medium text-blue-900">Personal Details</span>
                </div>
                <p className="text-sm text-blue-700">
                  Enter the basic personal information for the new user
                </p>
              </div>

              <div className="grid grid-cols-1 gap-6">
                <div className="space-y-2">
                  <Label htmlFor="fullname" className="flex items-center gap-2 font-medium">
                    <User className="h-4 w-4" />
                    Full Name *
                  </Label>
                  <Input
                    id="fullname"
                    placeholder="e.g. John Doe"
                    disabled={isSubmitting}
                    {...register("fullname")}
                    className={`${errors.fullname ? "border-red-500" : ""} transition-all duration-200`}
                  />
                  {errors.fullname && (
                    <div className="flex items-center gap-1 text-red-500 text-sm">
                      <AlertCircle className="h-3 w-3" />
                      {errors.fullname.message}
                    </div>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="email" className="flex items-center gap-2 font-medium">
                    <Mail className="h-4 w-4" />
                    Email Address
                  </Label>
                  <Input
                    id="email"
                    type="email"
                    placeholder="Auto-generated or enter custom email"
                    disabled={isSubmitting}
                    {...register("email")}
                    className={`${errors.email ? "border-red-500" : ""} transition-all duration-200`}
                  />
                  <p className="text-xs text-gray-500">
                    Email will be auto-generated from name or you can customize it
                  </p>
                  {errors.email && (
                    <div className="flex items-center gap-1 text-red-500 text-sm">
                      <AlertCircle className="h-3 w-3" />
                      {errors.email.message}
                    </div>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="phone" className="flex items-center gap-2 font-medium">
                    <Phone className="h-4 w-4" />
                    Phone Number *
                  </Label>
                  <Input
                    id="phone"
                    type="tel"
                    placeholder="e.g. 9841234567"
                    disabled={isSubmitting}
                    {...register("phone")}
                    className={`${errors.phone ? "border-red-500" : ""} transition-all duration-200`}
                  />
                  {errors.phone && (
                    <div className="flex items-center gap-1 text-red-500 text-sm">
                      <AlertCircle className="h-3 w-3" />
                      {errors.phone.message}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Step 2: Account Details */}
          {currentStep === 2 && (
            <div className="space-y-6">
              <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
                <div className="flex items-center gap-2 mb-2">
                  <Lock className="h-4 w-4 text-green-600" />
                  <span className="font-medium text-green-900">Account Configuration</span>
                </div>
                <p className="text-sm text-green-700">
                  Set up role, password, and address information
                </p>
              </div>

              <div className="space-y-6">
                <div className="space-y-3">
                  <Label htmlFor="role" className="flex items-center gap-2 font-medium">
                    <Shield className="h-4 w-4" />
                    User Role *
                  </Label>
                  <Select
                    defaultValue="teacher"
                    disabled={isSubmitting}
                    onValueChange={(value) =>
                      setValue("role", value as UserFormSchemaType["role"])
                    }
                  >
                    <SelectTrigger className={errors.role ? "border-red-500" : ""}>
                      <SelectValue placeholder="Select role" />
                    </SelectTrigger>
                    <SelectContent className="max-h-72">
                      {Object.entries(roleConfig).map(([role, config]) => {
                        const IconComponent = config.icon;
                        return (
                          <SelectItem key={role} value={role} className="py-3">
                            <div className="flex items-center gap-3">
                              <IconComponent className="h-4 w-4" />
                              <div className="flex flex-col">
                                <span className="font-medium capitalize">{role.replace(/([A-Z])/g, ' $1').trim()}</span>
                                <span className="text-xs text-gray-500">{config.description}</span>
                              </div>
                            </div>
                          </SelectItem>
                        );
                      })}
                    </SelectContent>
                  </Select>
                  {watchedFields.role && (
                    <Badge className={roleConfig[watchedFields.role as keyof typeof roleConfig].color}>
                      {roleConfig[watchedFields.role as keyof typeof roleConfig].description}
                    </Badge>
                  )}
                  {errors.role && (
                    <div className="flex items-center gap-1 text-red-500 text-sm">
                      <AlertCircle className="h-3 w-3" />
                      {errors.role.message}
                    </div>
                  )}
                </div>

                <div className="space-y-3">
                  <Label htmlFor="password" className="flex items-center gap-2 font-medium">
                    <Lock className="h-4 w-4" />
                    Password *
                  </Label>
                  <div className="relative">
                    <Input
                      id="password"
                      type={showPassword ? "text" : "password"}
                      placeholder="Enter secure password"
                      disabled={isSubmitting}
                      {...register("password")}
                      className={`pr-10 ${errors.password ? "border-red-500" : ""} transition-all duration-200`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      disabled={isSubmitting}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors"
                    >
                      {showPassword ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
                    </button>
                  </div>
                  
                  {/* Password strength indicator */}
                  {watchedFields.password && (
                    <div className="space-y-2">
                      <div className="flex items-center gap-2">
                        <div className="flex-1 bg-gray-200 rounded-full h-2">
                          <div 
                            className={`h-2 rounded-full transition-all duration-300 ${
                              passwordStrength.score < 40 ? "bg-red-500" : 
                              passwordStrength.score < 80 ? "bg-yellow-500" : "bg-green-500"
                            }`}
                            style={{ width: `${passwordStrength.score}%` }}
                          />
                        </div>
                        <span className={`text-sm font-medium ${passwordStrength.color}`}>
                          {passwordStrength.score < 40 ? "Weak" : passwordStrength.score < 80 ? "Medium" : "Strong"}
                        </span>
                      </div>
                      <p className={`text-xs ${passwordStrength.color}`}>
                        {passwordStrength.feedback}
                      </p>
                    </div>
                  )}
                  
                  {errors.password && (
                    <div className="flex items-center gap-1 text-red-500 text-sm">
                      <AlertCircle className="h-3 w-3" />
                      {errors.password.message}
                    </div>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="address" className="flex items-center gap-2 font-medium">
                    <MapPin className="h-4 w-4" />
                    Address *
                  </Label>
                  <Textarea
                    id="address"
                    placeholder="Enter complete address"
                    disabled={isSubmitting}
                    {...register("address")}
                    className={`${errors.address ? "border-red-500" : ""} transition-all duration-200 resize-none`}
                    rows={3}
                  />
                  {errors.address && (
                    <div className="flex items-center gap-1 text-red-500 text-sm">
                      <AlertCircle className="h-3 w-3" />
                      {errors.address.message}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Step 3: Review & Create */}
          {currentStep === 3 && (
            <div className="space-y-6">
              <div className="p-4 bg-purple-50 border border-purple-200 rounded-lg">
                <div className="flex items-center gap-2 mb-2">
                  <CheckCircle2 className="h-4 w-4 text-purple-600" />
                  <span className="font-medium text-purple-900">Review Information</span>
                </div>
                <p className="text-sm text-purple-700">
                  Please review all information before creating the user account
                </p>
              </div>

              <div className="space-y-4">
                <div className="bg-white border border-gray-200 rounded-lg p-4 space-y-4">
                  <h3 className="font-medium text-gray-900 border-b pb-2">Personal Information</h3>
                  <div className="grid grid-cols-1 gap-3">
                    <div className="flex items-center gap-3">
                      <User className="h-4 w-4 text-gray-400" />
                      <span className="font-medium">Name:</span>
                      <span>{watchedFields.fullname || "Not provided"}</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <Mail className="h-4 w-4 text-gray-400" />
                      <span className="font-medium">Email:</span>
                      <span>{watchedFields.email || "Not provided"}</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <Phone className="h-4 w-4 text-gray-400" />
                      <span className="font-medium">Phone:</span>
                      <span>{watchedFields.phone || "Not provided"}</span>
                    </div>
                  </div>
                </div>

                <div className="bg-white border border-gray-200 rounded-lg p-4 space-y-4">
                  <h3 className="font-medium text-gray-900 border-b pb-2">Account Details</h3>
                  <div className="grid grid-cols-1 gap-3">
                    <div className="flex items-center gap-3">
                      <Shield className="h-4 w-4 text-gray-400" />
                      <span className="font-medium">Role:</span>
                      <Badge className={roleConfig[watchedFields.role as keyof typeof roleConfig]?.color || ""}>
                        {watchedFields.role ? watchedFields.role.charAt(0).toUpperCase() + watchedFields.role.slice(1) : "Not selected"}
                      </Badge>
                    </div>
                    <div className="flex items-center gap-3">
                      <MapPin className="h-4 w-4 text-gray-400" />
                      <span className="font-medium">Address:</span>
                      <span>{watchedFields.address || "Not provided"}</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between p-4 bg-gray-50 border border-gray-200 rounded-lg">
                  <div className="flex items-center gap-2">
                    <UserCheck className="h-4 w-4 text-gray-600" />
                    <span className="font-medium">Account Status</span>
                  </div>
                  <Switch
                    checked={watchedFields.isActive}
                    disabled={isSubmitting}
                    onCheckedChange={(checked) => setValue("isActive", checked)}
                  />
                </div>
              </div>
            </div>
          )}

          {/* Navigation Buttons */}
          <div className="flex gap-3 pt-8 border-t">
            {currentStep > 1 && (
              <Button
                type="button"
                variant="outline"
                onClick={prevStep}
                disabled={isSubmitting}
                className="flex-1"
              >
                Previous
              </Button>
            )}
            
            {currentStep < totalSteps ? (
              <Button
                type="button"
                onClick={nextStep}
                disabled={isSubmitting}
                className="flex-1"
              >
                Next Step
              </Button>
            ) : (
              <Button 
                type="submit" 
                className="flex-1" 
                disabled={isSubmitting}
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin mr-2" />
                    Creating User...
                  </>
                ) : (
                  <>
                    <UserCheck className="h-4 w-4 mr-2" />
                    Create User
                  </>
                )}
              </Button>
            )}
            
            <Button
              type="button"
              variant="ghost"
              onClick={handleClose}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
          </div>
        </form>
      </SheetContent>
    </Sheet>
  );
};

export default UserForm;