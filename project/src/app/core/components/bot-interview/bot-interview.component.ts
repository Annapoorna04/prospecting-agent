import { ActivatedRoute, Router } from '@angular/router';
import { MessageService } from 'primeng/api';
import { Component, ElementRef, Inject, PLATFORM_ID, Renderer2, ViewChild } from '@angular/core';
import { environment } from '../../../../environments/environment';
import { UserService } from '../../../shared/services/user.service';
import { LoadingSpinnerService } from '../../../shared/services/loading-spinner.service';
import { ScreenRecorderService } from '../../../shared/services/screen-recording.service';
import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import { Store } from '@ngrx/store';
import { CompanyService } from '../../../features/company/services/company.service';
import { CommonService } from '../../../shared/services/common.service';
import { IAppState } from '../../store/core.state';
import { loadMasterDataAction } from '../../store/master-data/master-data.actions';
import { interval, Subscription } from 'rxjs';

@Component({
  selector: 'hb-bot-interview',
  templateUrl: './bot-interview.component.html',
  styleUrl: './bot-interview.component.scss'
})
export class BotInterviewComponent {

  apiresponse: any 
  // = {
  //   "success": true, "statusCode": 200, "data": {
  //     "skillGroups": [{
  //       "skillID": 1, "questions": [{ "questionID": 1, "questionText": "What is the default value of a boolean variable in Java?", "answerAID": 1, "answerAText": "true", "answerBID": 2, "answerBText": "false", "answerCID": 3, "answerCText": "null", "answerDID": 4, "answerDText": "0", "answer": null }, { "questionID": 2, "questionText": "Which keyword is used to create a subclass in Java?", "answerAID": 5, "answerAText": "extends", "answerBID": 6, "answerBText": "implements", "answerCID": 7, "answerCText": "inherits", "answerDID": 8, "answerDText": "super", "answer": null }, { "questionID": 3, "questionText": "What is a Java Virtual Machine (JVM)?", "answerAID": 9, "answerAText": "A physical machine to run Java code", "answerBID": 10, "answerBText": "An abstract computing machine that enables a computer to run Java programs", "answerCID": 11, "answerCText": "A part of the Java Development Kit", "answerDID": 12, "answerDText": "A Java library", "answer": null }, { "questionID": 4, "questionText": "Which of the following data types can store decimal values in Java?", "answerAID": 13, "answerAText": "int", "answerBID": 14, "answerBText": "char", "answerCID": 15, "answerCText": "boolean", "answerDID": 16, "answerDText": "double", "answer": null }, { "questionID": 5, "questionText": "What encapsulation in Java means?", "answerAID": 17, "answerAText": "Hiding the internal state of an object", "answerBID": 18, "answerBText": "Creating instances from classes", "answerCID": 19, "answerCText": "Checking types during compile time", "answerDID": 20, "answerDText": "Having multiple methods with the same name", "answer": null }, { "questionID": 6, "questionText": "What will happen if you try to compile and run this code: int x = 5; if(x = 5) { System.out.println(x); }", "answerAID": 21, "answerAText": "Compiles and prints 5", "answerBID": 22, "answerBText": "Compiles but throws an error at runtime", "answerCID": 23, "answerCText": "Compiles and prints nothing", "answerDID": 24, "answerDText": "Does not compile due to syntax error", "answer": null }, { "questionID": 7, "questionText": "Which of the following collections is ordered in Java?", "answerAID": 25, "answerAText": "HashMap", "answerBID": 26, "answerBText": "HashSet", "answerCID": 27, "answerCText": "TreeSet", "answerDID": 28, "answerDText": "ArrayList", "answer": null }, { "questionID": 8, "questionText": "What is the use of the 'final' keyword in Java?", "answerAID": 29, "answerAText": "To stop a thread", "answerBID": 30, "answerBText": "To declare constants or prevent method overriding", "answerCID": 31, "answerCText": "To finalize memory allocation", "answerDID": 32, "answerDText": "To define a new keyword", "answer": null }, { "questionID": 9, "questionText": "Which of the following is a functional interface in Java?", "answerAID": 33, "answerAText": "Runnable", "answerBID": 34, "answerBText": "Serializable", "answerCID": 35, "answerCText": "Comparable", "answerDID": 36, "answerDText": "All of the above", "answer": null }, { "questionID": 10, "questionText": "How can you prevent a class from being inherited in Java?", "answerAID": 37, "answerAText": "Make it abstract", "answerBID": 38, "answerBText": "Make it final", "answerCID": 39, "answerCText": "Use the static keyword", "answerDID": 40, "answerDText": "Use private constructor", "answer": null }, { "questionID": 11, "questionText": "What is the purpose of the Java garbage collector?", "answerAID": 41, "answerAText": "To improve application performance", "answerBID": 42, "answerBText": "To manage memory by removing unreferenced objects", "answerCID": 43, "answerCText": "To compile Java code", "answerDID": 44, "answerDText": "To execute Java bytecode", "answer": null }, { "questionID": 12, "questionText": "Which design pattern ensures that a class has only one instance?", "answerAID": 45, "answerAText": "Factory Pattern", "answerBID": 46, "answerBText": "Singleton Pattern", "answerCID": 47, "answerCText": "Prototype Pattern", "answerDID": 48, "answerDText": "Adapter Pattern", "answer": null }, { "questionID": 13, "questionText": "What does the 'volatile' keyword indicate in Java?", "answerAID": 49, "answerAText": "The variable can be overridden", "answerBID": 50, "answerBText": "The variable can change unexpectedly in multithreaded environments", "answerCID": 51, "answerCText": "The variable is immutable", "answerDID": 52, "answerDText": "The variable is not thread-safe", "answer": null }, { "questionID": 14, "questionText": "What is the role of the 'synchronized' keyword in Java?", "answerAID": 53, "answerAText": "To initiate a thread", "answerBID": 54, "answerBText": "To lock a method or block for thread safety", "answerCID": 55, "answerCText": "To optimize code execution", "answerDID": 56, "answerDText": "To declare a variable", "answer": null }, { "questionID": 15, "questionText": "Which of these is an advantage of the Java Collections Framework?", "answerAID": 57, "answerAText": "High performance in linear operations", "answerBID": 58, "answerBText": "It provides more data structures than C++ STL", "answerCID": 59, "answerCText": "Simplifies data manipulation and storage", "answerDID": 60, "answerDText": "All of the above", "answer": null }, { "questionID": 16, "questionText": "What keyword is used to handle exceptions in Java?", "answerAID": 61, "answerAText": "catch", "answerBID": 62, "answerBText": "try", "answerCID": 63, "answerCText": "throw", "answerDID": 64, "answerDText": "All of the above", "answer": null }, { "questionID": 17, "questionText": "Which method is called when an object is created?", "answerAID": 65, "answerAText": "initialize()", "answerBID": 66, "answerBText": "start()", "answerCID": 67, "answerCText": "constructor", "answerDID": 68, "answerDText": "create()", "answer": null }, { "questionID": 18, "questionText": "What does the 'this' keyword refer to in Java?", "answerAID": 69, "answerAText": "The current object instance", "answerBID": 70, "answerBText": "The parent class", "answerCID": 71, "answerCText": "The main method", "answerDID": 72, "answerDText": "The static context", "answer": null }, { "questionID": 19, "questionText": "What does JVM stand for?", "answerAID": 73, "answerAText": "Java Visual Machine", "answerBID": 74, "answerBText": "Java Variable Manager", "answerCID": 75, "answerCText": "Java Virtual Machine", "answerDID": 76, "answerDText": "Java Visual Model", "answer": null }, { "questionID": 20, "questionText": "Which statement about Java is false?", "answerAID": 77, "answerAText": "Java is platform-independent", "answerBID": 78, "answerBText": "Java supports multiple inheritance through interfaces", "answerCID": 79, "answerCText": "Java can use pointers", "answerDID": 80, "answerDText": "Java supports automatic garbage collection", "answer": null }, { "questionID": 21, "questionText": "What will be the output of System.out.println(\"Hello\" + null);?", "answerAID": 81, "answerAText": "Hello", "answerBID": 82, "answerBText": "Hello null", "answerCID": 83, "answerCText": "null", "answerDID": 84, "answerDText": "Compiler error", "answer": null }, { "questionID": 22, "questionText": "What is the significance of hashCode() method in Java?", "answerAID": 85, "answerAText": "It converts a string to integer", "answerBID": 86, "answerBText": "It ensures the uniqueness of the object", "answerCID": 87, "answerCText": "It helps in the implementation of hash-based collections", "answerDID": 88, "answerDText": "All of the above", "answer": null }, { "questionID": 23, "questionText": "Which of the following is not a keyword in Java?", "answerAID": 89, "answerAText": "int", "answerBID": 90, "answerBText": "Boolean", "answerCID": 91, "answerCText": "class", "answerDID": 92, "answerDText": "case", "answer": null }, { "questionID": 24, "questionText": "How do you define an array in Java?", "answerAID": 93, "answerAText": "int arr[];", "answerBID": 94, "answerBText": "array int[];", "answerCID": 95, "answerCText": "new array int;", "answerDID": 96, "answerDText": "int array;", "answer": null }, { "questionID": 25, "questionText": "What are the four main principles of Object-Oriented Programming?", "answerAID": 97, "answerAText": "Polymorphism, Encapsulation, Inheritance, Abstraction", "answerBID": 98, "answerBText": "Polymorphism, Aggregation, Inheritance, Data hiding", "answerCID": 99, "answerCText": "Encapsulation, Data hiding, Inheritance, Composition", "answerDID": 100, "answerDText": "Abstraction, Data hiding, Cohesion, Coupling", "answer": null }, { "questionID": 26, "questionText": "What happens if you try to create an instance of an abstract class?", "answerAID": 101, "answerAText": "It creates a default instance", "answerBID": 102, "answerBText": "It throws a compilation error", "answerCID": 103, "answerCText": "It runs but cannot be referenced directly", "answerDID": 104, "answerDText": "It throws a runtime exception", "answer": null }, { "questionID": 27, "questionText": "Which collection class allows duplicate elements in Java?", "answerAID": 105, "answerAText": "HashSet", "answerBID": 106, "answerBText": "TreeSet", "answerCID": 107, "answerCText": "Vector", "answerDID": 108, "answerDText": "HashMap", "answer": null }, {
  //         "questionID": 28, "questionText": "What does the 'instanceof' operator do?", "answerAID": 109, "answerAText": "Checks if an object is an instance of a class or subclass", "answerBID": 110, "answerBText": "Initializes an object", "answerCID": 111, "answerCText": "Generates a new instance", "answerDID": 112, "answerDText": "Casts an object to another  type", "answer": null
  //       }, { "questionID": 29, "questionText": "What can cause a NullPointerException in Java?", "answerAID": 113, "answerAText": "Accessing an object that hasn’t been initialized", "answerBID": 114, "answerBText": "Dividing by zero", "answerCID": 115, "answerCText": "Accessing an array out of bounds", "answerDID": 116, "answerDText": "All of the above", "answer": null }, { "questionID": 30, "questionText": "Which Java feature simplifies working with objects and provides a blueprint for creating more objects?", "answerAID": 117, "answerAText": "Interface", "answerBID": 118, "answerBText": "Class", "answerCID": 119, "answerCText": "Module", "answerDID": 120, "answerDText": "Constructor", "answer": null }, { "questionID": 31, "questionText": "Which statement is true about Java?", "answerAID": 121, "answerAText": "Java passes arguments by reference", "answerBID": 122, "answerBText": "Java passes arguments by value", "answerCID": 123, "answerCText": "Java can only use primitive types", "answerDID": 124, "answerDText": "Java has no support for multiple inheritance", "answer": null }, { "questionID": 32, "questionText": "Which of the following is used to import other classes in Java?", "answerAID": 125, "answerAText": "#include", "answerBID": 126, "answerBText": "import", "answerCID": 127, "answerCText": "require", "answerDID": 128, "answerDText": "include", "answer": null }, { "questionID": 33, "questionText": "What will happen if a thread is blocked in Java?", "answerAID": 129, "answerAText": "The thread will terminate", "answerBID": 130, "answerBText": "The thread will pause until notified to continue", "answerCID": 131, "answerCText": "The thread will consume more resources", "answerDID": 132, "answerDText": "The thread will automatically restart", "answer": null }, { "questionID": 34, "questionText": "How do you declare a method that does not return a value in Java?", "answerAID": 133, "answerAText": "void methodName()", "answerBID": 134, "answerBText": "return methodName()", "answerCID": 135, "answerCText": "methodName() returns nothing", "answerDID": 136, "answerDText": "methodName() null", "answer": null }, { "questionID": 35, "questionText": "Which operator is used for string concatenation in Java?", "answerAID": 137, "answerAText": "& ", "answerBID": 138, "answerBText": "+", "answerCID": 139, "answerCText": "* ", "answerDID": 140, "answerDText": "#", "answer": null }, { "questionID": 36, "questionText": "What does it mean for a method to be static in Java?", "answerAID": 141, "answerAText": "It can only be accessed by instances", "answerBID": 142, "answerBText": "It belongs to the class, not instances", "answerCID": 143, "answerCText": "It is synchronized", "answerDID": 144, "answerDText": "It is private ", "answer": null }, { "questionID": 37, "questionText": "What is the difference between '==' and 'equals()' method in Java ? ", "answerAID": 145, "answerAText": "Both perform the same function", "answerBID": 146, "answerBText": "== checks reference while equals() checks value", "answerCID": 147, "answerCText": "== checks value while equals() checks reference", "answerDID": 148, "answerDText": "== is used for primitives only", "answer": null }, { "questionID": 38, "questionText": "Which keyword is used to inherit a class in Java ? ", "answerAID": 149, "answerAText": "inherit", "answerBID": 150, "answerBText": "extends", "answerCID": 151, "answerCText": "implements", "answerDID": 152, "answerDText": "inherits", "answer": null }, { "questionID": 39, "questionText": "What is multithreading in Java?", "answerAID": 153, "answerAText": "Multiple copies of a program running simultaneously", "answerBID": 154, "answerBText": "Executing multiple threads in one process", "answerCID": 155, "answerCText": "Running multiple processes in a batch", "answerDID": 156, "answerDText": "Executing multiple methods in sequence", "answer": null }, { "questionID": 40, "questionText": "How can you stop a thread from executing in Java?", "answerAID": 157, "answerAText": "Terminate method", "answerBID": 158, "answerBText": "Kill method", "answerCID": 159, "answerCText": "interrupt method", "answerDID": 160, "answerDText": "End method", "answer": null }, { "questionID": 41, "questionText": "What is a transient variable in Java?", "answerAID": 161, "answerAText": "A variable that is not serialized", "answerBID": 162, "answerBText": "A variable that can change value", "answerCID": 163, "answerCText": "A variable that is not modifiable", "answerDID": 164, "answerDText": "A variable that holds temporary data", "answer": null }, { "questionID": 42, "questionText": "What is the function of the 'super' keyword ? ", "answerAID": 165, "answerAText": "To refer to the immediate parent class’s methods and constructors", "answerBID": 166, "answerBText": "To create a new instance of the parent class", "answerCID": 167, "answerCText": "To invoke parent class methods directly", "answerDID": 168, "answerDText": "To denote an abstract class", "answer": null }, { "questionID": 43, "questionText": "When is the finalize() method executed in Java?", "answerAID": 169, "answerAText": "Immediately after creating an object", "answerBID": 170, "answerBText": "Before garbage collection occurs", "answerCID": 171, "answerCText": "When a thread is interrupted", "answerDID": 172, "answerDText": "At the end of the program execution", "answer": null }, { "questionID": 44, "questionText": "What is the purpose of the 'throw' keyword in Java ? ", "answerAID": 173, "answerAText": "Used to create an exception object", "answerBID": 174, "answerBText": "To throw an exception explicitly", "answerCID": 175, "answerCText": "To catch an exception", "answerDID": 176, "answerDText": "To declare an exception", "answer": null }, { "questionID": 45, "questionText": "What is the difference between List and Set in Java?", "answerAID": 177, "answerAText": "List allows duplicates, Set does not", "answerBID": 178, "answerBText": "Set maintains order, List does not", "answerCID": 179, "answerCText": "List is mutable, Set is immutable", "answerDID": 180, "answerDText": "They are the same", "answer": null }, { "questionID": 46, "questionText": "What does the 'volatile' keyword do in Java ? ", "answerAID": 181, "answerAText": "Prevents threading issues", "answerBID": 182, "answerBText": "Declares a constant variable", "answerCID": 183, "answerCText": "Marks a method as needing synchronization", "answerDID": 184, "answerDText": "Makes a variable non- accessible", "answer": null }, { "questionID": 47, "questionText": "What is a deadlock in Java ? ", "answerAID": 185, "answerAText": "When resources are not released", "answerBID": 186, "answerBText": "When two threads are blocked forever waiting for each other", "answerCID": 187, "answerCText": "When a thread terminates unexpectedly", "answerDID": 188, "answerDText": "When a thread is running faster than normal", "answer": null }, { "questionID": 48, "questionText": "What do you mean by method overloading?", "answerAID": 189, "answerAText": "Defining multiple methods with the same name but different signatures", "answerBID": 190, "answerBText": "Defining methods in multiple classes", "answerCID": 191, "answerCText": "Using methods with the same signature", "answerDID": 192, "answerDText": "Returning different values from methods", "answer": null }, {
  //         "questionID": 49, "questionText": "Which exception is thrown when an array is accessed with an illegal index?", "answerAID": 193, "answerAText": "NullPointerException", "answerBID": 194, "answerBText":
  //           "ArrayIndexOutOfBoundsException", "answerCID": 195, "answerCText": "NumberFormatException", "answerDID": 196, "answerDText": "IndexOutOfBoundsException", "answer": null
  //       }, { "questionID": 50, "questionText": "Why is String immutable in Java?", "answerAID": 197, "answerAText": "For security and performance reasons", "answerBID": 198, "answerBText": "To keep them unchangeable", "answerCID": 199, "answerCText": "It makes copying strings easier", "answerDID": 200, "answerDText": "All of the above", "answer": null }], "skillName": ""
  //     }, {
  //       "skillID": 9, "questions": [{ "questionID": 51, "questionText": "What is the correct file extension for Python files?", "answerAID": 201, "answerAText": ".py", "answerBID": 202, "answerBText": ".pt", "answerCID": 203, "answerCText": ".p", "answerDID": 204, "answerDText": ".python", "answer": null }, { "questionID": 52, "questionText": "Which of the following is a valid variable name in Python?", "answerAID": 205, "answerAText": "1variable", "answerBID": 206, "answerBText": "variable_1", "answerCID": 207, "answerCText": "variable-1", "answerDID": 208, "answerDText": "variable 1", "answer": null }, { "questionID": 53, "questionText": "What keyword is used to define a function in Python?", "answerAID": 209, "answerAText": "function", "answerBID": 210, "answerBText": "def", "answerCID": 211, "answerCText": "fun", "answerDID": 212, "answerDText": "define", "answer": null }, { "questionID": 54, "questionText": "How do you insert COMMENTS in Python code?", "answerAID": 213, "answerAText": "// This is a comment", "answerBID": 214, "answerBText": "<!-- This is a comment -->", "answerCID": 215, "answerCText": "# This is a comment", "answerDID": 216, "answerDText": "/* This is a comment */", "answer": null }, { "questionID": 55, "questionText": "What is the output of print(type([]))?", "answerAID": 217, "answerAText": "<class 'list'>", "answerBID": 218, "answerBText": "<type 'list'>", "answerCID": 219, "answerCText": "[]", "answerDID": 220, "answerDText": "None", "answer": null }, { "questionID": 56, "questionText": "What does the len() function do?", "answerAID": 221, "answerAText": "Returns length of the object", "answerBID": 222, "answerBText": "Checks if object is empty", "answerCID": 223, "answerCText": "Returns the sum of the object", "answerDID": 224, "answerDText": "None of the above", "answer": null }, { "questionID": 57, "questionText": "Which of the following data types is immutable in Python?", "answerAID": 225, "answerAText": "List", "answerBID": 226, "answerBText": "Set", "answerCID": 227, "answerCText": "Dictionary", "answerDID": 228, "answerDText": "Tuple", "answer": null }, { "questionID": 58, "questionText": "Which of the following is a built-in data type in Python?", "answerAID": 229, "answerAText": "Array", "answerBID": 230, "answerBText": "Hashmap", "answerCID": 231, "answerCText": "Dictionary", "answerDID": 232, "answerDText": "Stack", "answer": null }, { "questionID": 59, "questionText": "How do you open a file in Python?", "answerAID": 233, "answerAText": "open('file.txt')", "answerBID": 234, "answerBText": "file.open('file.txt')", "answerCID": 235, "answerCText": "open_file('file.txt')", "answerDID": 236, "answerDText": "None of the above", "answer": null }, { "questionID": 60, "questionText": "What is the correct way to create a function called 'my_function'?", "answerAID": 237, "answerAText": "function my_function()", "answerBID": 238, "answerBText": "define my_function[]", "answerCID": 239, "answerCText": "def my_function():", "answerDID": 240, "answerDText": "my_function() = function", "answer": null }, { "questionID": 61, "questionText": "How do you create a for loop in Python?", "answerAID": 241, "answerAText": "for i in range(5):", "answerBID": 242, "answerBText": "for i = 0 to 5", "answerCID": 243, "answerCText": "for each i in 5", "answerDID": 244, "answerDText": "for i: 0-5", "answer": null }, { "questionID": 62, "questionText": "What is 'self' in Python?", "answerAID": 245, "answerAText": "It represents the instance of the class", "answerBID": 246, "answerBText": "It is a keyword in Python", "answerCID": 247, "answerCText": "It is used for recursion", "answerDID": 248, "answerDText": "It represents the parent class", "answer": null }, { "questionID": 63, "questionText": "How can you concatenate two lists in Python?", "answerAID": 249, "answerAText": "list1 + list2", "answerBID": 250, "answerBText": "list1.append(list2)", "answerCID": 251, "answerCText": "list1.add(list2)", "answerDID": 252, "answerDText": "list1.concat(list2)", "answer": null }, { "questionID": 64, "questionText": "How do you handle exceptions in Python?", "answerAID": 253, "answerAText": "try-except block", "answerBID": 254, "answerBText": "try-catch block", "answerCID": 255, "answerCText": "handle-exception", "answerDID": 256, "answerDText": "catch block", "answer": null }, { "questionID": 65, "questionText": "Which of the following methods can add an item to a dictionary in Python?", "answerAID": 257, "answerAText": "add()", "answerBID": 258, "answerBText": "append()", "answerCID": 259, "answerCText": "put()", "answerDID": 260, "answerDText": "update() or item[key] = value", "answer": null }, { "questionID": 66, "questionText": "What will be the output of print(2 ** 3)?", "answerAID": 261, "answerAText": "8", "answerBID": 262, "answerBText": "6", "answerCID": 263, "answerCText": "9", "answerDID": 264, "answerDText": "5", "answer": null }, { "questionID": 67, "questionText": "What library is used for data manipulation and analysis?", "answerAID": 265, "answerAText": "matplotlib", "answerBID": 266, "answerBText": "pandas", "answerCID": 267, "answerCText": "numpy", "answerDID": 268, "answerDText": "scikit-learn", "answer": null }, { "questionID": 68, "questionText": "Which statement is used to create a class in Python?", "answerAID": 269, "answerAText": "class ClassName:", "answerBID": 270, "answerBText": "create ClassName:", "answerCID": 271, "answerCText": "make ClassName:", "answerDID": 272, "answerDText": "def ClassName:", "answer": null }, { "questionID": 69, "questionText": "What will be the output of 'x' in the following code: x = [1, 2, 3]; x.append([4, 5])?", "answerAID": 273, "answerAText": "[1, 2, 3, 4, 5]", "answerBID": 274, "answerBText": "[1, 2, 3, [4, 5]]", "answerCID": 275, "answerCText": "[1, 2, 3, 4, 5, [4, 5]]", "answerDID": 276, "answerDText": "Error", "answer": null }, { "questionID": 70, "questionText": "What does 'list comprehension' allow you to do?", "answerAID": 277, "answerAText": "Create new lists from existing iterables", "answerBID": 278, "answerBText": "Convert lists to strings", "answerCID": 279, "answerCText": "Count items in lists", "answerDID": 280, "answerDText": "Sort lists", "answer": null }, { "questionID": 71, "questionText": "How can you sort a dictionary by its keys in Python?", "answerAID": 281, "answerAText": "sorted(dict)", "answerBID": 282, "answerBText": "sort(dict)", "answerCID": 283, "answerCText": "dict.sort()", "answerDID": 284, "answerDText": "sorted(dict.items())", "answer": null }, { "questionID": 72, "questionText": "How will you read all lines from a file 'file.txt'?", "answerAID": 285, "answerAText": "file.read()", "answerBID": 286, "answerBText": "file.readlines()", "answerCID": 287, "answerCText": "file.getlines()", "answerDID": 288, "answerDText": "file.all()", "answer": null }, { "questionID": 73, "questionText": "What is the purpose of the __init__ method in Python?", "answerAID": 289, "answerAText": "To initialize class attributes", "answerBID": 290, "answerBText": "To create a new method", "answerCID": 291, "answerCText": "To delete an object", "answerDID": 292, "answerDText": "To define class properties", "answer": null }, { "questionID": 74, "questionText": "What does the 'with' statement do in Python?", "answerAID": 293, "answerAText": "Handles exceptions automatically", "answerBID": 294, "answerBText": "Reads files correctly", "answerCID": 295, "answerCText": "Manages resources efficiently", "answerDID": 296, "answerDText": "Creates context for a variable", "answer": null }, {
  //         "questionID": 75, "questionText": "What is a generator in Python?", "answerAID": 297, "answerAText": "A function that returns a single value", "answerBID": 298, "answerBText": "A function that returns a list", "answerCID": 299, "answerCText": "A function that returns an             iterator", "answerDID": 300, "answerDText": "A class type", "answer": null
  //       }, { "questionID": 76, "questionText": "How do you define a class method in Python ? ", "answerAID": 301, "answerAText": "@classmethod decorator", "answerBID": 302, "answerBText": "@staticmethod decorator", "answerCID": 303, "answerCText": "@method decorator", "answerDID": 304, "answerDText": "def class_method(): ", "answer": null }, { "questionID": 77, "questionText": "Which library is commonly used for numerical computations in Python?", "answerAID": 305, "answerAText": "numpy", "answerBID": 306, "answerBText": "pandas", "answerCID": 307, "answerCText": "matplotlib", "answerDID": 308, "answerDText": "scikit - learn", "answer": null }, { "questionID": 78, "questionText": "How would you convert a string to a list?", "answerAID": 309, "answerAText": "list(string)", "answerBID": 310, "answerBText": "string.split()", "answerCID": 311, "answerCText": "list.split(string)", "answerDID": 312, "answerDText": "string.to_list()", "answer": null }, { "questionID": 79, "questionText": "What function do you use to read a single line from a file?", "answerAID": 313, "answerAText": "read()", "answerBID": 314, "answerBText": "readline()", "answerCID": 315, "answerCText": "readlines()", "answerDID": 316, "answerDText": "single_line_read()", "answer": null }, { "questionID": 80, "questionText": "How can you remove an element from a list in Python?", "answerAID": 317, "answerAText": "remove()", "answerBID": 318, "answerBText": "delete ()", "answerCID": 319, "answerCText": "discard()", "answerDID": 320, "answerDText": "pop()", "answer": null }, { "questionID": 81, "questionText": "What symbol is used for comments in Python ? ", "answerAID": 321, "answerAText": "//", "answerBID": 322, "answerBText": "#", "answerCID": 323, "answerCText": "/* */", "answerDID": 324, "answerDText": "<!-- -->", "answer": null }, { "questionID": 82, "questionText": "How do you define a private attribute in a class?", "answerAID": 325, "answerAText": "With a single underscore _", "answerBID": 326, "answerBText": "With a double underscore __", "answerCID": 327, "answerCText": "With a hash #", "answerDID": 328, "answerDText": "It cannot be done in Python", "answer": null }, { "questionID": 83, "questionText": "What method would you use to find the length of a dictionary?", "answerAID": 329, "answerAText": "len()", "answerBID": 330, "answerBText": "length()", "answerCID": 331, "answerCText": "count()", "answerDID": 332, "answerDText": "size()", "answer": null }, { "questionID": 84, "questionText": "What does the continue statement do in Python?", "answerAID": 333, "answerAText": "Skips the rest of the code inside a loop", "answerBID": 334, "answerBText": "Ends the loop", "answerCID": 335, "answerCText": "Pauses the loop", "answerDID": 336, "answerDText": "None of the above", "answer": null }, { "questionID": 85, "questionText": "Which of the following functions can be used for round-off in Python?", "answerAID": 337, "answerAText": "int()", "answerBID": 338, "answerBText": "round()", "answerCID": 339, "answerCText": "math.round()", "answerDID": 340, "answerDText": "floor()", "answer": null }, { "questionID": 86, "questionText": "How do you generate random numbers in Python?", "answerAID": 341, "answerAText": "random.random()", "answerBID": 342, "answerBText": "rand.number()", "answerCID": 343, "answerCText": "randomize()", "answerDID": 344, "answerDText": "rand()", "answer": null }, { "questionID": 87, "questionText": "What is the output of print(bool('False'))?", "answerAID": 345, "answerAText": "False", "answerBID": 346, "answerBText": "True", "answerCID": 347, "answerCText": "0", "answerDID": 348, "answerDText": "Error", "answer": null }, { "questionID": 88, "questionText": "Which of the following commands is used to install a package using pip?", "answerAID": 349, "answerAText": "pip install package_name", "answerBID": 350, "answerBText": "pip get package_name", "answerCID": 351, "answerCText": "pip add package_name", "answerDID": 352, "answerDText": "pip download package_name", "answer": null }, { "questionID": 89, "questionText": "Which keyword is used to import a module in Python?", "answerAID": 353, "answerAText": "require", "answerBID": 354, "answerBText": "include", "answerCID": 355, "answerCText": "import", "answerDID": 356, "answerDText": "using", "answer": null }, { "questionID": 90, "questionText": "What is a lambda function in Python?", "answerAID": 357, "answerAText": "Anonymous function", "answerBID": 358, "answerBText": "Function with loops", "answerCID": 359, "answerCText": "Recursive function", "answerDID": 360, "answerDText": "None of the above", "answer": null }, { "questionID": 91, "questionText": "How do you declare a global variable inside a function?", "answerAID": 361, "answerAText": "global var_name", "answerBID": 362, "answerBText": "declare var_name", "answerCID": 363, "answerCText": "var_name = global", "answerDID": 364, "answerDText": "global.variable_name", "answer": null }, { "questionID": 92, "questionText": "What are *args and **kwargs used for?", "answerAID": 365, "answerAText": "To pass a variable number of arguments to a function", "answerBID": 366, "answerBText": "To define class variables", "answerCID": 367, "answerCText": "To create nested functions", "answerDID": 368, "answerDText": "None of the above", "answer": null }, { "questionID": 93, "questionText": "What does 'is' operator do in Python?", "answerAID": 369, "answerAText": "Checks equality", "answerBID": 370, "answerBText": "Checks type", "answerCID": 371, "answerCText": "Checks object identity", "answerDID": 372, "answerDText": "Checks variable type", "answer": null }, { "questionID": 94, "questionText": "How would you create a list of square numbers from 1 to 10?", "answerAID": 373, "answerAText": "[x**2 for x in range(1,11)]", "answerBID": 374, "answerBText": "list(range(1, 11**2))", "answerCID": 375, "answerCText": "[square(x) for x in range(1, 11)]", "answerDID": 376, "answerDText": "range(1, 11)^2", "answer": null }, { "questionID": 95, "questionText": "What is the difference between a shallow copy and a deep copy?", "answerAID": 377, "answerAText": "Shallow copy duplicates references, deep copy duplications everything", "answerBID": 378, "answerBText": "Deep copy is faster than shallow copy", "answerCID": 379, "answerCText": "They are the same", "answerDID": 380, "answerDText": "Deep copy creates a new object, shallow copy does not", "answer": null }, { "questionID": 96, "questionText": "What does the map() function do in Python?", "answerAID": 381, "answerAText": "Applies a function to every item in an iterable", "answerBID": 382, "answerBText": "Creates a dictionary", "answerCID": 383, "answerCText": "Merges lists", "answerDID": 384, "answerDText": "Filters items in a list", "answer": null }, {
  //         "questionID": 97, "questionText": "How do you access the first element in a tuple?", "answerAID": 385, "answerAText": "tuple[1]", "answerBID": 386, "answerBText": "tuple(0)", "answerCID": 387, "answerCText":
  //           "tuple[0]", "answerDID": 388, "answerDText": "First(tuple)", "answer": null
  //       }, { "questionID": 98, "questionText": "What is the result of the expression '3' + 3 in Python?", "answerAID": 389, "answerAText": "6", "answerBID": 390, "answerBText": "33", "answerCID": 391, "answerCText": "TypeError", "answerDID": 392, "answerDText": "None", "answer": null }, { "questionID": 99, "questionText": "Which method can be used for converting strings to uppercase?", "answerAID": 393, "answerAText": "upper()", "answerBID": 394, "answerBText": "uppercase()", "answerCID": 395, "answerCText": "toUpperCase()", "answerDID": 396, "answerDText": "capitalize()", "answer": null }, { "questionID": 100, "questionText": "In Python, what would you use to pause the execution of a program?", "answerAID": 397, "answerAText": "sleep()", "answerBID": 398, "answerBText": "pause()", "answerCID": 399, "answerCText": "wait()", "answerDID": 400, "answerDText": "hold()", "answer": null }, { "questionID": 101, "questionText": "What is the default return value of a function that does not return anything?", "answerAID": 401, "answerAText": "None", "answerBID": 402, "answerBText": "0", "answerCID": 403, "answerCText": "''", "answerDID": 404, "answerDText": "False", "answer": null }, { "questionID": 102, "questionText": "What is the __str__ method used for?", "answerAID": 405, "answerAText": "For string representation of objects", "answerBID": 406, "answerBText": "For defining string literals", "answerCID": 407, "answerCText": "To convert strings to bytes", "answerDID": 408, "answerDText": "For handling string exceptions", "answer": null }, { "questionID": 103, "questionText": "Which statement is used to check if a value exists within a sequence?", "answerAID": 409, "answerAText": "find", "answerBID": 410, "answerBText": "in", "answerCID": 411, "answerCText": "exist", "answerDID": 412, "answerDText": "check", "answer": null }, { "questionID": 104, "questionText": "What is the maximum number of items a dictionary can hold?", "answerAID": 413, "answerAText": "Unlimited", "answerBID": 414, "answerBText": "255", "answerCID": 415, "answerCText": "1234", "answerDID": 416, "answerDText": "1024", "answer": null }, { "questionID": 105, "questionText": "What type of loop is 'while'?", "answerAID": 417, "answerAText": "Infinite loop", "answerBID": 418, "answerBText": "Conditional loop", "answerCID": 419, "answerCText": "Timing loop", "answerDID": 420, "answerDText": "Action loop", "answer": null }, { "questionID": 106, "questionText": "What does exception handling do?", "answerAID": 421, "answerAText": "Prevents program crashes", "answerBID": 422, "answerBText": "Ignores errors", "answerCID": 423, "answerCText": "Allows compilation of code that doesn't run", "answerDID": 424, "answerDText": "Handles logical flow", "answer": null }, { "questionID": 107, "questionText": "Which Python module is used for regex?", "answerAID": 425, "answerAText": "re", "answerBID": 426, "answerBText": "regex", "answerCID": 427, "answerCText": "string", "answerDID": 428, "answerDText": "re.compile", "answer": null }, { "questionID": 108, "questionText": "How do you convert a Python list to a set?", "answerAID": 429, "answerAText": "set(list)", "answerBID": 430, "answerBText": "list.to_set()", "answerCID": 431, "answerCText": "set.list()", "answerDID": 432, "answerDText": "list.as_set()", "answer": null }, { "questionID": 109, "questionText": "How do you create a copy of a list without altering the original list?", "answerAID": 433, "answerAText": "list.copy()", "answerBID": 434, "answerBText": "list[:]", "answerCID": 435, "answerCText": "list.clone()", "answerDID": 436, "answerDText": "list.new()", "answer": null }, {
  //         "questionID": 110, "questionText": "What is the main purpose of the 'assert' statement in Python?", "answerAID":
  //           437, "answerAText": "To create conditions", "answerBID": 438, "answerBText": "To debug the code", "answerCID": 439, "answerCText": "To validate conditions are true", "answerDID": 440, "answerDText": "To stop execution", "answer": null
  //       }, { "questionID": 111, "questionText": "Which built-in function can be used to convert a list into a tuple?", "answerAID": 441, "answerAText": "list()", "answerBID": 442, "answerBText": "convert()", "answerCID": 443, "answerCText": "tuple()", "answerDID": 444, "answerDText": "as_tuple()", "answer": null }, { "questionID": 112, "questionText": "What is the difference between local variables and global variables?", "answerAID": 445, "answerAText": "Local variables can be accessed anywhere; global variables can only be accessed locally", "answerBID": 446, "answerBText": "Global variables are declared outside functions; local are inside", "answerCID": 447, "answerCText": "Local variables are faster than global variables", "answerDID": 448, "answerDText": "There is no difference", "answer": null }], "skillName": ""
  //     }], "totalMarks": 0, "passMarks": 0, "timeLeft": "00:00:00"
  //   }, "message": "GetBot Questions successful"
  // }



  images = {
    logo: `${environment.imageSrc}/logo.png`,
    white_logo: `${environment.imageSrc}/logo-white.png`,
  }

  @ViewChild("videoElement") public videoElement!: ElementRef;
  private stream: MediaStream | null = null;
  viewTermAndConditions: boolean = true;
  TandCChecked: boolean = false;

  skillsSelected = false
  selectedSkillId: any = null
  selectedSkillIdIndex: number = 0
  currentSelectedQuestion = 0
  isCameraOn: boolean = false;
  visible = false
  questionset: any
  token!: string
  currentQuestionID!: number;
  interviewCompleted: boolean = false;

  totalMinutes = 30;  // Set the initial countdown time
  timeLeft!: number;   // Time left in seconds
  interval: any;
  timerExpired: boolean = false;
  lastQuestion: any

  constructor(
    private rotuer: Router,
    private userService: UserService,
    private toastService: MessageService,
    private loadingService: LoadingSpinnerService,
    private screenRecorderService: ScreenRecorderService,
    private commonService: CommonService,
    private store: Store<IAppState>,
    private companyService: CompanyService,
    private route: ActivatedRoute,
    @Inject(PLATFORM_ID) private platformId: Object,
    @Inject(DOCUMENT) private document: Document,

  ) {
  }

  async ngAfterViewInit() {
    // await this.setupDevicesid();
    this.token = this.route.snapshot.queryParams['token'];

    this.commonService.getbotquestions(this.token).subscribe({
      next: (res: any) => {
        console.log(res)
        if (res.success) {
          this.fetchQuestionSet(res)
          this.totalMinutes = res.data.timeLeft;
          this.timeLeft = this.commonService.convertTimeToSeconds(this.totalMinutes);
        }
      }, error: (err: Error) => {
        this.toastService.add({
          severity: 'error',
          summary: 'Error: Bot Interview',
          detail: this.userService.getErrorMassage()
        });
      }
    })


  }

  fetchQuestionSet(apiresponse: any) {
    this.apiresponse = apiresponse
    if (isPlatformBrowser(this.platformId)) {

      let data: any = localStorage.getItem('hiperbrains-state');
      if (data) {
        data = JSON.parse(data)
      }

      if (!data?.core?.masterData) {
        this.loadingService.showLoading()
        this.commonService.getMasterData().subscribe(masterData => {
          this.loadingService.hideLoading()
          this.store.dispatch(loadMasterDataAction({ masterData }));
        })
      }

      this.loadingService.showLoading()
      this.questionset = this.apiresponse?.data?.skillGroups
      this.questionset = this.questionset?.map((dat: any) => {
        const val = data?.core?.masterData?.skills?.find((e: any) => e.skillID == dat?.skillID)
        dat.label = val?.skillName
        return dat
      })
      console.log("question-set", this.questionset)
      const lastSkill = this.questionset[this.questionset.length - 1];
      const questions = lastSkill.questions;
      this.lastQuestion = questions[questions.length - 1];
      console.log('last question', this.lastQuestion)
      this.loadingService.hideLoading()
    }

  }

  leftOutQuestionSkillsetIndex: any
  allAnswerSubmitted = false
  checkAllAnswerSubmitted() {
    for (let index = 0; index < this.questionset.length; index++) {
      const leftOutAnswer = this.questionset[index].questions.find((e: any) => e.answer == null);
      if (leftOutAnswer) {
        this.leftOutQuestionSkillsetIndex = index;
        this.allAnswerSubmitted = false;
        return
      }
    }
    this.allAnswerSubmitted = true;
  }

  changeSkillIndex() {
    this.submitAnswer();
    let questionSetLength = this.questionset.length - 1
    if (this.selectedSkillIdIndex < questionSetLength) {
      this.selectedSkillIdIndex = this.selectedSkillIdIndex + 1
    } else {
      this.selectedSkillIdIndex = this.leftOutQuestionSkillsetIndex
    }
    this.stepperClick(this.selectedSkillIdIndex)
    this.currentQuestionID = this.getSelectedSkillQuestion()?.questions[0]?.questionID
    this.submitAnswer();

  }

  async setupDevicesid() {
    if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
      try {
        this.stream = await navigator.mediaDevices.getUserMedia({
          video: true
        });
        if (this.stream) {
          this.videoElement.nativeElement.srcObject = this.stream;
          this.videoElement.nativeElement.play();
          this.videoElement.nativeElement.controls = false;
          this.videoElement.nativeElement.style.transform = 'scaleX(-1)';
          this.isCameraOn = true;
          // this.error = null;
        } else {
          console.log("You have no output video device")
          this.isCameraOn = false;
          this.stream = null;
        }
      } catch (e) {
        // alert("Please enable video to continue with interview!")
        this.isCameraOn = false;
        this.stream = null;
        console.log("You have no output video device", e)


      }
    }
  }

  checkCameraStatus() {
    if (!this.stream) {
      return false;
    }
    const videoTracks = this.stream.getVideoTracks();
    return videoTracks.length > 0 && videoTracks[0].readyState === 'live';

  }

  interviewStarted = false

  startInterview() {
    if (!this.checkCameraStatus()) {
      this.toastService.add({
        severity: 'error',
        summary: 'Error: Bot Interview',
        detail: 'Please enable video to continue with the interivew!'
      });
      return;
    }
    if (!this.selectedSkillId) {
      this.toastService.add({
        severity: 'error',
        summary: 'Error: Bot Interview',
        detail: 'Please select one skill set'
      });
      return;
    }
    this.startCountdown()
    this.interviewStarted = true
    // this.startTimer();
    this.selectedSkillIdIndex = this.questionset.findIndex((item: any) => item.skillID == this.selectedSkillId)
    this.currentQuestionID = this.getSelectedSkillQuestion()?.questions[0]?.questionID
    this.submitAnswer();
  }

  async acceptTandC() {
    this.loadingService.showLoading()
    this.viewTermAndConditions = false;
    this.visible = false
    await this.setupDevicesid();
    this.startRecording()
  }

  setAnswer(questionid: any, answerid: any, data: any) {
    console.log(data)
    if (!questionid && !answerid) return
    if(this.apiresponse?.data?.tokenUsedCount > 0 && data?.isViewed){
      this.toastService.add({
        severity: 'error',
        summary: 'Error: Bot Interview',
        detail: 'This answer cannot be changed!'
      });
      return;
    }
    
    this.currentQuestionID = questionid;
    let ind: any = this.getSelectedSkillQuestion()?.questions.findIndex((e: any) => e?.questionID == questionid)
    const selectedSkillQuestion = this.getSelectedSkillQuestion();
    if (selectedSkillQuestion && selectedSkillQuestion.questions && ind >= 0 && ind < selectedSkillQuestion.questions.length) {
      selectedSkillQuestion.questions[ind].answer = answerid;
    }
    console.log(this.getSelectedSkillQuestion()?.questions[ind]);
  }

  getSelectedSkillQuestion() {
    return this.questionset?.find((e: any) => e.skillID == this.selectedSkillId)
  }

  selectedSkillsetQuestionAnsweredCount = 0
  calculateSelectedSkillQuestionSubmittedAnswer() {
    this.questionset?.forEach((e: any) => {
      if (e.skillID == this.selectedSkillId) {
        let count = 0
        e.questions.forEach((q: any) => {
          if (q.answer) {
            count++
          }
        })
        this.selectedSkillsetQuestionAnsweredCount = count
      }
    })

    console.log(this.selectedSkillsetQuestionAnsweredCount);

  }

  previous() {
    if (this.currentSelectedQuestion == 0) return
    this.currentSelectedQuestion--
    this.checkAllAnswerSubmitted()
    this.calculateSelectedSkillQuestionSubmittedAnswer()
  }

  next() {
    if (this.currentSelectedQuestion == this.getSelectedSkillQuestion()?.questions?.length) return
    this.currentSelectedQuestion++
    this.submitAnswer();
    this.currentQuestionID = this.getSelectedSkillQuestion()?.questions?.[this.currentSelectedQuestion]?.questionID;
    this.submitAnswer();
    this.checkAllAnswerSubmitted()
    this.calculateSelectedSkillQuestionSubmittedAnswer()
    console.log(this.allAnswerSubmitted);

  }


  finalSubmit() {
    // this.selectedSkillId = null
    this.interviewStarted = false
    this.submitBotInterview()
  }

  terminateTest() {
    this.stopRecording()
  }

  isRecording = false;
  private mediaStreamTracks: MediaStreamTrack[] = [];

  async startRecording() {
    try {
      const constraints = {
        video: {
          displaySurface: 'monitor',
          logicalSurface: true,
          cursor: 'always'
        }
      };

      this.stream = await navigator.mediaDevices.getDisplayMedia(constraints);

      // Store the media stream tracks
      this.mediaStreamTracks = this.stream.getTracks();

      // Set up event listeners for track ended events
      this.mediaStreamTracks.forEach(track => {
        track.onended = () => {
          this.handleStopSharing();
        };
      });

      this.screenRecorderService.startRecording(this.stream);
      this.isRecording = true;
    } catch (error) {
      console.error('Error starting screen recording:', error);
    }
  }

  async stopRecording() {
    try {
      if (this.stream) {
        this.stream.getTracks().forEach(track => track.stop());
      }

      const blob = await this.screenRecorderService.stopRecording();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'recording.webm';
      document.body.appendChild(a); // Append to body to ensure it works in some browsers
      a.click();
      document.body.removeChild(a); // Remove from body
      URL.revokeObjectURL(url);

      this.isRecording = false;

      if (this.recordingStooppedByUser) {
        alert('Please donot stop recording manually')
        this.recordingStooppedByUser = false
        this.startRecording()
      }

    } catch (error) {
      console.error('Error stopping screen recording:', error);
    }
  }
  recordingStooppedByUser = false
  private handleStopSharing() {
    // This method is called when the user clicks "Stop sharing"
    if (this.isRecording) {
      this.recordingStooppedByUser = true
      this.stopRecording();
    }
    console.log('Screen sharing has been stopped by the user.');
  }

  stepperClick(event: any) {
    console.log(event, this.selectedSkillIdIndex)
    this.selectedSkillId = this.questionset[this.selectedSkillIdIndex]?.skillID;
    this.allAnswerSubmitted = true
    // let temp = this.questionset[this.selectedSkillIdIndex].questions.findIndex((e: any) => e.answer == null)
    this.currentSelectedQuestion = 0
    this.calculateSelectedSkillQuestionSubmittedAnswer()
  }

  submitAnswer() {
    let answer: any = this.getSelectedSkillQuestion()?.questions.find((e: any) => e?.questionID == this.currentQuestionID)

    console.log("ans", answer)
    if (!answer?.questionID) return
    if(this.apiresponse?.data?.tokenUsedCount > 0 && answer?.isViewed) return;
    let payload: any = {
      botInterviewQuestionID: answer?.botInterviewQuestionID,
      answerID: answer?.answer ? answer?.answer : null,
      token: this.token
    }
    this.commonService.submitanswer(payload).subscribe({
      next: (res: any) => {

      }, error: (err: Error) => {
        this.toastService.add({
          severity: 'error',
          summary: 'Error: Bot Interview',
          detail: this.userService.getErrorMassage()
        });
      }
    })
  }

  submitBotInterview() {
    this.submitAnswer();
    this.commonService.submitbotinterview(this.token).subscribe({
      next: (res: any) => {
        if(res.success) {
          if(!this.timerExpired){
            this.interviewCompleted = true;
            this.selectedSkillId = null
            this.currentSelectedQuestion = 0
          }
        } else {
          this.selectedSkillId = null
            this.currentSelectedQuestion = 0
          this.toastService.add({
            severity: 'error',
            summary: 'Error: Bot Interview',
            detail: res.message
          });
        }
      }, error: (err: Error) => {
        this.toastService.add({
          severity: 'error',
          summary: 'Error: Bot Interview',
          detail: this.userService.getErrorMassage()
        });
      }
    })
  }

  onInterviewCompleted(){
    this.interviewCompleted = false;
    this.rotuer.navigateByUrl('/home')
  }

  onTimeExpired(){
    this.interviewCompleted = true;
    this.timerExpired = false;
  }

  startCountdown() {
    this.timeLeft = this.commonService.convertTimeToSeconds(this.totalMinutes); // Convert minutes to seconds
    this.interval = setInterval(() => {
      if (this.timeLeft > 0) {
        this.timeLeft--;
      } else {
        this.triggerTimerEndEvent();
        clearInterval(this.interval);
        // this.interviewCompleted = true;
      }
    }, 1000);
  }

  getFormattedTime(): string {
    const minutes = Math.floor(this.timeLeft / 60);
    const seconds = this.timeLeft % 60;
    return `${this.padZero(minutes)}:${this.padZero(seconds)}`;
  }

  padZero(value: number): string {
    return value < 10 ? '0' + value : value.toString();
  }

  triggerTimerEndEvent() {
    this.timerExpired = true;
    this.finalSubmit()
    // alert("Time's up!");
  }

  isLastQuestion(): boolean{
    // console.log(this.apiresponse?.data?.skillGroups[this.apiresponse?.data?.skillGroups?.length - 1]?.questions[this.currentSelectedQuestion]?.questionID, this.selectedSkillIdIndex)
    if(this.lastQuestion?.questionID == this.apiresponse?.data?.skillGroups[this.selectedSkillIdIndex]?.questions[this.currentSelectedQuestion]?.questionID){
      return true;
    } else {
      return false
    }
    // console.log({lastQuestion: this.lastQuestion, currentSelectedQuestion:this.currentSelectedQuestion})
  }

}
