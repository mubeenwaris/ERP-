import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
} from "@nestjs/common";
import { Observable } from "rxjs";
import { map } from "rxjs/operators";

/**
 * Response Interceptor
 *
 * Standardizes all API responses to:
 * {
 *   success: boolean,
 *   message: string,
 *   data: any
 * }
 */
@Injectable()
export class ResponseInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const request = context.switchToHttp().getRequest();
    const path = request.url || request.path || "";

    return next.handle().pipe(
      map((data) => {
        // Skip wrapping for auth endpoints (login/register responses have specific format)
        if (path.includes("/auth/login") || path.includes("/auth/register")) {
          // Auth responses should be wrapped to maintain consistency
          // But ensure user object is properly included
          if (
            data &&
            typeof data === "object" &&
            "access_token" in data &&
            "user" in data
          ) {
            return {
              success: true,
              message: "Operation completed successfully",
              data: data,
            };
          }
        }

        // If response is already in the correct format, return as-is
        if (data && typeof data === "object" && "success" in data) {
          return data;
        }

        // If response has a message property, use it
        if (data && typeof data === "object" && "message" in data) {
          return {
            success: true,
            message: data.message,
            data: data.data || (Object.keys(data).length > 1 ? data : null),
          };
        }

        // Default success response
        return {
          success: true,
          message: "Operation completed successfully",
          data: data,
        };
      }),
    );
  }
}
