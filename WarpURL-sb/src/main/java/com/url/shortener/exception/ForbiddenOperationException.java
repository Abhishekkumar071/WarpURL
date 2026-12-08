package com.url.shortener.exception;

/**
 * Thrown when a user attempts to read analytics, edit, or delete a link they do not own.
 */
public class ForbiddenOperationException extends RuntimeException {
    public ForbiddenOperationException(String message) {
        super(message);
    }
}
