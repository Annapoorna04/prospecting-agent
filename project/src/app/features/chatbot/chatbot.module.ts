import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { ChatbotWidgetComponent } from './chatbot-widget/chatbot-widget.component';

@NgModule({
    declarations: [
        ChatbotWidgetComponent
    ],
    imports: [
        CommonModule,
        FormsModule,
        RouterModule
    ],
    exports: [
        ChatbotWidgetComponent
    ]
})
export class ChatbotModule { }
