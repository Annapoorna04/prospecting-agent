type DataResponseType<T> = Prettier<{
    data: Prettier<T>;
    message: string;
    statusCode: number;
    success: boolean;
}>;

type Prettier<T> = {
    [Key in keyof T]: T[Key] extends  { [key: string] : {}} ? Prettier<T[Key]> : T[Key];
} & {}

