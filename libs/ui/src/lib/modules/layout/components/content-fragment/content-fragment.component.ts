import { Component, OnInit, Input, ChangeDetectionStrategy } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { AsyncPipe } from '@angular/common';
import { MarkdownParsePipe } from '../../pipes/markdown-parse/markdown-parse.pipe';

@Component({
    selector: 'supremegaming-content-fragment',
    templateUrl: './content-fragment.component.html',
    styleUrls: ['./content-fragment.component.scss'],
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [AsyncPipe, MarkdownParsePipe]
})
export class ContentFragmentComponent implements OnInit {
  @Input()
  public url: string;

  public content: Observable<string>;

  constructor(private http: HttpClient) {}

  public ngOnInit() {
    this.content = this.http.get(this.url, { responseType: 'text' });
  }
}
