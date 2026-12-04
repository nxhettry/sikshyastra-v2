import z from "zod";

export const LogbookFormSchema = z
  .object({
    unit: z.string().min(1, "Please select a unit"),
    topic: z.string().min(1, "Please select a topic"),
    description: z.string().optional(),
    methodology: z.string().min(1, "Please select a teaching methodology"),
    methodologyOther: z.string().optional(),
    media: z.string().min(1, "Please select teaching media"),
    mediaOther: z.string().optional(),
    duration: z
      .number()
      .min(1, "Duration must be at least 1 minute")
      .max(300, "Duration cannot exceed 300 minutes"),
    topicCompleted: z.boolean(),
  })
  .refine(
    (data) => {
      if (data.methodology === "Other") {
        return (
          !!data.methodologyOther && data.methodologyOther.trim().length > 0
        );
      }
      return true;
    },
    {
      message: "Please specify the teaching methodology",
      path: ["methodologyOther"],
    }
  )
  .refine(
    (data) => {
      if (data.media === "Other") {
        return !!data.mediaOther && data.mediaOther.trim().length > 0;
      }
      return true;
    },
    {
      message: "Please specify the teaching media",
      path: ["mediaOther"],
    }
  );

export type LogbookFormSchemaType = z.infer<typeof LogbookFormSchema>;
