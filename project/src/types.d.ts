type FormControl = import("@angular/forms").FormControl;
type DataResponseType<T> = {
    data: T;
    message: string;
    statusCode: number;
    success: boolean;
}

type PrettierIgnore = FormControl;

type Prettier<T> = {
    [Key in keyof T]: T[Key] extends object ? T[Key] extends PrettierIgnore ? T[Key] : Prettier<T[Key]> : T[Key];
} & {}