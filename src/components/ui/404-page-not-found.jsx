import React from 'react';
import { Button } from "./button";

export function NotFoundPage({ 
  header = "404", 
  title = "Look like you're lost",
  message = "The page you are looking for is not available!" 
}) {
  return (
    <section className="bg-white font-serif min-h-screen flex items-center justify-center">
      <div className="container mx-auto">
        <div className="flex justify-center">
          <div className="w-full sm:w-10/12 md:w-8/12 text-center">
            <div
              className="h-[250px] sm:h-[350px] md:h-[400px] bg-center bg-no-repeat bg-contain"
              style={{ backgroundImage: "url('/dribbble_1.gif')" }}
              aria-hidden="true"
            >
              <h1 className="text-center text-black text-6xl sm:text-7xl md:text-8xl pt-6 sm:pt-8">
                {header}
              </h1>
            </div>

            <div className="mt-[-50px]">
              <h3 className="text-2xl text-black sm:text-3xl font-bold mb-4">
                {title}
              </h3>
              <p className="mb-6 text-black sm:mb-5">
                {message}
              </p>

              <Button
                variant="default"
                onClick={() => window.location.href = '/'}
                className="my-5 bg-green-600 hover:bg-green-700 text-white"
              >
                Go to Home
              </Button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
