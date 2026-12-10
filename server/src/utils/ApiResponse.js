
export class ApiResponse {
  constructor(statusCode = 200, message = "Success", data) {
    this.success = true;
    this.statusCode = statusCode;
    this.message = message;

    if (data !== undefined) {
      this.data = data;
    }
  }
}
