import { z } from "zod";

export const emailField = z
  .string()
  .trim()
  .toLowerCase()
  .pipe(z.email({ error: "Informe um e-mail válido." }));

export const signInSchema = z.object({
  email: emailField,
  password: z.string().min(1, { error: "Informe sua senha." }),
});

export const signUpSchema = z
  .object({
    email: emailField,
    password: z
      .string()
      .min(8, { error: "A senha deve ter pelo menos 8 caracteres." })
      .max(72, { error: "A senha deve ter no máximo 72 caracteres." }),
    confirmPassword: z.string().min(1, { error: "Confirme sua senha." }),
  })
  .refine((value) => value.password === value.confirmPassword, {
    error: "As senhas não coincidem.",
    path: ["confirmPassword"],
  });

export type SignInInput = z.infer<typeof signInSchema>;
export type SignUpInput = z.infer<typeof signUpSchema>;
