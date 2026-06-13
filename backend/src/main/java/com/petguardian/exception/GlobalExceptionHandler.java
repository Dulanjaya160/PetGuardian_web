package com.petguardian.exception;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ControllerAdvice;
import org.springframework.web.bind.annotation.ExceptionHandler;

import java.util.HashMap;
import java.util.Map;

@ControllerAdvice
public class GlobalExceptionHandler {

    @ExceptionHandler(RuntimeException.class)
    public ResponseEntity<Map<String, String>> handleRuntimeException(RuntimeException ex) {
        Map<String, String> response = new HashMap<>();
        response.put("error", "Resource Error");
        response.put("message", ex.getMessage());

        // Check if it's a "not found" style message to return a more specific status
        if (ex.getMessage() != null && ex.getMessage().contains("not found")) {
            return new ResponseEntity<>(response, HttpStatus.NOT_FOUND);
        }

        return new ResponseEntity<>(response, HttpStatus.BAD_REQUEST);
    }

    @ExceptionHandler(org.springframework.dao.DataIntegrityViolationException.class)
    public ResponseEntity<Map<String, String>> handleDataIntegrityViolationException(Exception ex) {
        Map<String, String> response = new HashMap<>();
        response.put("error", "Database Error");
        response.put("message",
                "A database constraint was violated. Please ensure all related records (like the owner) exist.");
        return new ResponseEntity<>(response, HttpStatus.CONFLICT);
    }

    /**
     * Handles @Valid constraint violations — returns 400 Bad Request with a map of
     * { field: errorMessage } entries so errors are readable by the frontend.
     */
    @ExceptionHandler(org.springframework.web.bind.MethodArgumentNotValidException.class)
    public ResponseEntity<Map<String, Object>> handleValidationException(
            org.springframework.web.bind.MethodArgumentNotValidException ex) {
        Map<String, Object> response = new HashMap<>();
        Map<String, String> fieldErrors = new HashMap<>();

        // Field-level violations (e.g. @NotBlank, @Positive, @PastOrPresent)
        ex.getBindingResult().getFieldErrors().forEach(error ->
                fieldErrors.put(error.getField(), error.getDefaultMessage())
        );

        // Class-level / cross-field violations (e.g. @AssertTrue on nextDueDateValid)
        ex.getBindingResult().getGlobalErrors().forEach(error ->
                fieldErrors.put(error.getObjectName(), error.getDefaultMessage())
        );

        response.put("error", "Validation Failed");
        response.put("fields", fieldErrors);
        return new ResponseEntity<>(response, HttpStatus.BAD_REQUEST);
    }
}
