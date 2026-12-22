export enum HttpCode {
  OK = 200,
  CREATED = 201,
  NOT_MODIFIED = 304,
  BAD_REQUEST = 400,
  UNAUTHORIZED = 401,
  FORBIDDEN = 403,
  NOT_FOUND = 404,
  INTERNAL_SERVER_ERROR = 500,
}

export enum Message {
  SOMETHING_WENT_WRONG = "Something went wrong!",
  NO_DATA_FOUND = "No data is found!",
  CREATE_FAILED = "Create is failed!",
  UPDATE_FAILED = "Update is failed!",
  NOT_ENOUGH_STOCK = "Not enough stock for this order!",

  USED_NICK_PHONE = "U r inserting used nick or phone",
  TOKEN_CREATION_FAILED = "Token creation error!",
  BLOCKED_USER = "This user is blocked, pls contact admin",
  NO_MEMBER_NICK = "No member with that member nick",
  WRONG_PASSWORD = "Wrong password!",
  NOT_AUTHENTICATED = "You are not authenticated, pls login first.",
  WRONG_INPUT = "Please fill in all required fields correctly!",
  SIGNUP_DISABLED = "Shop signup is disabled on this server!",
  WRONG_SIGNUP_CODE = "Wrong admin signup code!",

  WRONG_FILE_TYPE = "Only .jpg, .jpeg or .png images are allowed!",
  FILE_TOO_LARGE = "Each image must be 5 MB or smaller!",
  UPLOAD_FAILED = "Image upload failed!",
 }

class Errors extends Error {
  public code: HttpCode;
  public message: Message;
  
  static standard = {
    code: HttpCode.INTERNAL_SERVER_ERROR,
    message: Message.SOMETHING_WENT_WRONG,
  };

  constructor(statusCode: HttpCode, statusMessage: Message) {
    super();
    this.code = statusCode;
    this.message = statusMessage;
  }
}

export default Errors;