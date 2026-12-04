import z from "zod";

export const HomeworkFormSchema = z
  .object({
    targetKey: z.string().min(1, "Please select a class & subject"),
    title: z.string().min(1, "Please enter a title").max(200),
    description: z.string().max(2000).optional(),
    assignedDate: z.string().min(1, "Please pick the assigned date"),
    dueDate: z.string().optional(),
  })
  .refine(
    (data) =>
      !data.dueDate ||
      !data.assignedDate ||
      new Date(data.dueDate) >= new Date(data.assignedDate),
    {
      message: "Due date cannot be before the assigned date",
      path: ["dueDate"],
    }
  );

export type HomeworkFormSchemaType = z.infer<typeof HomeworkFormSchema>;
