package com.url.shortener.exception;

/**
 * Thrown when a requested URL mapping or resource does not exist or has been deleted.
 */
public class ResourceNotFoundException extends RuntimeException {
    public ResourceNotFoundException(String message) {
        super(message);
    }
}
