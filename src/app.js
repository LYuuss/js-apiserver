import createError from 'http-errors';
import express from 'express';
import path from 'path';
import logger from 'morgan';

import indexRouter from './routes/index.js';
import usersRouter from './routes/users.js';
import infoRouter from './routes/info.js';
import createCharactersRouter from './routes/characters.js';
import createPicturesRouter from './routes/pictures.js'
import createCheckRulesRouter from './routes/checkRules.js';
import createFightRouter from './routes/fight.js';
import cachePolicy from './middlewares/cachePolicy.js';

var app = express();

// view engine setup
app.set('views', path.join(import.meta.dirname, '..', 'views'));
app.set('view engine', 'ejs');

app.use(cachePolicy);
app.use(logger('dev'));
app.use(express.json());
app.use(express.urlencoded({ extended: false }));

app.use('/', indexRouter);
app.use('/users', usersRouter);
app.use('/info', infoRouter);
app.use('/characters', createCharactersRouter());
app.use('/pictures', createPicturesRouter());
app.use('/check_rules', createCheckRulesRouter());
app.use('/fight', createFightRouter());

// catch 404 and forward to error handler
app.use(function(req, res, next) {
  next(createError(404));
});

// error handler
app.use(function(err, req, res, next) {
  // set locals, only providing error in development
  res.locals.message = err.message;
  res.locals.error = req.app.get('env') === 'development' ? err : {};

  // render the error page
  res.status(err.status || 500);
  res.render('error');
});

export default app;
