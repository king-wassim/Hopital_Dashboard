import { IsEmail, IsString, Length } from 'class-validator';

export class LoginDto {
  @IsEmail()
  email!: string;

  @IsString()
  @Length(3, 30)
  hospitalId!: string;

  @IsString()
  @Length(6, 120)
  password!: string;
}
